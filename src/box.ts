import { debounce, type Events, Keymap, MarkdownRenderChild, parseFrontMatterTags, parseYaml, TFile } from "obsidian";
import type InfoboxPlugin from "./main";
import { matchDesign, type Design, type Row, type Section, type Source } from "./designs";
import { BESTIARY_UPDATED, isExtending, withExtended } from "./extended";
import { campaignYear, findProperty } from "./formula";
import { findLineage, listChildren, listMarriages } from "./lineage";
import { findStatblock } from "./statblock";
import { alternativeName, isEmpty, isPlaceholder, parseLink } from "./values";

interface Picture {
	tab: string;
	value: string;
	/** Null if it can't be found. */
	src: string | null;
}

export class Infobox extends MarkdownRenderChild {
	private drawn = "";
	/** Which image is showing. Kept while the box redraws, but not saved. */
	private tab = 0;
	/** Read from the note the first time a design needs it, so other notes skip the work. */
	private statblock: ReturnType<typeof findStatblock> | undefined;
	/** Other notes whose properties this box shows. */
	private readsFrom = new Set<string>();
	/** Set once the box shows marriages or children, which can change when someone else's note does. */
	private lineage: ReturnType<typeof findLineage> = null;
	private stopLineage = () => {};
	private missingImage = false;
	private drawSoon = debounce(() => this.draw(), 300, true);

	constructor(
		container: HTMLElement,
		private plugin: InfoboxPlugin,
		private sourcePath: string,
		private code: string,
	) {
		super(container);
	}

	onload() {
		this.plugin.boxes.add(this);
		this.registerEvent(
			this.plugin.app.metadataCache.on("changed", (file, text) => {
				const isOwn = file.path === this.sourcePath;
				if (isOwn && this.statblock !== undefined) this.statblock = findStatblock(text);
				if (isOwn || this.readsFrom.has(file.path)) this.draw();
			}),
		);
		this.registerEvent(
			(this.plugin.app.workspace as Events).on(BESTIARY_UPDATED, () => {
				if (isExtending(this.statblock)) this.drawSoon();
			}),
		);
		this.draw();
	}

	onunload() {
		this.plugin.boxes.delete(this);
		this.stopLineage();
		this.drawSoon.cancel();
	}

	/** Obsidian may keep the box when its note gets another name. */
	renamed(from: string, to: string) {
		if (this.sourcePath !== from) return;
		this.sourcePath = to;
		this.drawSoon();
	}

	retryImages() {
		if (this.missingImage) this.draw();
	}

	private family(rows: string, own: Record<string, unknown>): string[] {
		const lineage = findLineage(this.plugin.app);
		if (lineage !== this.lineage) {
			this.stopLineage();
			this.lineage = lineage;
			this.stopLineage = lineage?.onChange(() => this.drawSoon()) ?? (() => {});
		}
		return rows === "children" ? listChildren(lineage, this.sourcePath) : listMarriages(lineage, this.sourcePath, own);
	}

	private async loadStatblock() {
		const file = this.plugin.app.vault.getAbstractFileByPath(this.sourcePath);
		const text = file instanceof TFile ? await this.plugin.app.vault.cachedRead(file) : "";
		// An edit may have brought newer text while this was being read.
		if (this.statblock === undefined) this.statblock = findStatblock(text);
		if (this.plugin.boxes.has(this)) this.draw(true);
	}

	private properties(path: string): Record<string, unknown> {
		return this.plugin.app.metadataCache.getCache(path)?.frontmatter ?? {};
	}

	private findDesign(properties: Record<string, unknown>, wanted: unknown): Design | string {
		const { designs } = this.plugin;
		if (wanted) {
			const name = String(wanted).toLowerCase();
			return designs.find((d) => d.name.toLowerCase() === name) ?? `There's no infobox design called "${wanted}".`;
		}
		const match = matchDesign(designs, properties);
		if (match) return match;
		if (this.plugin.designErrors.length) return `There's a mistake in your infobox designs. ${this.plugin.designErrors.join(" ")}`;
		const tags = [...new Set(designs.map((design) => design.tag))].sort().join(", ");
		return `Give this note one of these tags for its infobox: ${tags}. Or name a design in the block, such as "design: NPC".`;
	}

	private read(source: Source, own: Record<string, unknown>): unknown {
		if (source.note) {
			const file = this.plugin.app.metadataCache.getFirstLinkpathDest(source.note, this.sourcePath);
			if (!file) return null;
			this.readsFrom.add(file.path);
			return this.properties(file.path)[source.field ?? ""];
		}
		if (source.lineage) {
			if (!["marriages", "children"].includes(source.lineage)) throw new Error(`"lineage" can only be "marriages" or "children"`);
			return this.family(source.lineage, own);
		}
		if (source.field) return findProperty(own, source.field);
		if (source.statblock) {
			if (this.statblock instanceof Error) throw this.statblock;
			const value = this.join(withExtended(this.statblock ?? {}), source.statblock);
			if (!isEmpty(value)) return value;
		}
		if (source.or) return this.join(own, source.or);
		return null;
	}

	/** Several fields share one row, such as CR and role. */
	private join(values: Record<string, unknown>, fields: string | string[]): unknown {
		const filled = [fields].flat().map((field) => findProperty(values, field)).filter((value) => !isEmpty(value));
		return filled.length > 1 ? filled.map((value) => [value].flat().join(", ")).join(" ") : filled[0];
	}

	private calculate(row: Row, own: Record<string, unknown>): { value?: unknown; error?: string } {
		try {
			if (!row.formula) return { value: this.read(row.source, own) };
			if (row.formula instanceof Error) throw row.formula;
			return {
				value: row.formula((name, bracketed) =>
					name.toLowerCase() === "year" && !bracketed ? this.year(own) : findProperty(own, name),
				),
			};
		} catch (error) {
			return { error: (error as Error).message };
		}
	}

	private year(own: Record<string, unknown>): unknown {
		const hub = this.plugin.app.metadataCache.getFirstLinkpathDest(this.plugin.settings.yearNote, "");
		if (!hub) return null;
		this.readsFrom.add(hub.path);
		const tags = (parseFrontMatterTags(own) ?? []).map((tag) => tag.slice(1));
		return campaignYear(tags, this.properties(hub.path));
	}

	/** Skips the work when nothing the box shows has changed, unless `force` is set. */
	draw(force = false) {
		const own = this.properties(this.sourcePath);
		let options: { design?: unknown; tabs?: unknown } = {};
		let design: Design | string;
		try {
			options = parseYaml(this.code) ?? {};
			design = this.findDesign(own, options.design);
		} catch {
			design = "The text in this infobox block isn't valid YAML.";
		}
		this.readsFrom.clear();

		if (typeof design === "string") {
			this.drawn = "";
			this.containerEl.empty();
			this.containerEl.createDiv({ cls: "cinfobox-message", text: design });
			return;
		}

		const rows = design.sections.flatMap((section) => section.rows);
		if (this.statblock === undefined && rows.some((row) => row.source.statblock)) {
			void this.loadStatblock();
			return;
		}

		const images = this.pickImages(design, own, options.tabs);
		this.missingImage = images.some(({ src }) => !src);
		const sections = design.sections
			.map((section) => ({
				section,
				rows: section.rows
					.map((row) => ({ label: row.label, ...this.calculate(row, own) }))
					.filter((row) => row.error || !isEmpty(row.value)),
			}))
			.filter(({ rows }) => rows.length > 0);

		const drawn = JSON.stringify([design.name, images, sections]);
		if (!force && drawn === this.drawn) return;
		this.drawn = drawn;

		this.containerEl.empty();
		const box = this.containerEl.createDiv({ cls: "cinfobox" });
		this.drawImages(box, images);
		for (const { section, rows } of sections) {
			const table = this.drawSection(box, section);
			for (const row of rows) {
				const line = table.createDiv({ cls: "cinfobox-row" });
				// Real bold text, so it takes the bold colour set by the theme or a snippet.
				line.createEl("strong", { cls: "cinfobox-label", text: row.label });
				const cell = line.createDiv({ cls: "cinfobox-value" });
				if (row.error) cell.createSpan({ cls: "cinfobox-error", text: row.error });
				else for (const value of [row.value].flat()) if (!isEmpty(value)) this.drawValue(cell.createDiv(), value);
			}
		}
	}

	/** Every real image, or else the first placeholder on its own. */
	private pickImages(design: Design, own: Record<string, unknown>, names: unknown): Picture[] {
		const pictures = design.images.map(({ field, tab }) => ({ field, tab: tab || "Standard" }));
		// Any note can hold more alternatives in art1, art2 and so on.
		const extras = Object.keys(own)
			.filter((field) => /^art\d+$/.test(field) && !pictures.some((picture) => picture.field === field))
			.map((field) => Number(field.slice(3)))
			.sort((a, b) => a - b);
		if (design.images.length) {
			for (const number of extras) {
				pictures.push({ field: `art${number}`, tab: alternativeName(number) });
			}
		}

		const filled = pictures
			.map(({ field, tab }) => ({ tab, value: own[field] }))
			.filter((picture): picture is { tab: string; value: string } => typeof picture.value === "string" && picture.value.trim() !== "");
		const real = filled.filter(({ value }) => !isPlaceholder(value));
		const shown = real.length ? real : filled.slice(0, 1);

		const custom = Array.isArray(names) ? names : [];
		return shown.map(({ tab, value }, i) => ({ tab: isEmpty(custom[i]) ? tab : String(custom[i]), value, src: this.findImage(value) }));
	}

	private drawImages(box: HTMLElement, images: Picture[]) {
		if (images.length < 2) {
			if (images.length) this.drawImage(box, images[0]);
			return;
		}
		// The attribute stops Obsidian opening a sidebar when the tabs are swiped on a phone.
		const bar = box.createDiv({ cls: "cinfobox-tabs", attr: { role: "tablist", "data-ignore-swipe": "true" } });
		const tabs = images.map(({ tab }) => bar.createDiv({ cls: "cinfobox-tab", text: tab, attr: { role: "tab" } }));
		const panels = images.map((image) => this.drawImage(box, image));

		const show = (chosen: number) => {
			this.tab = chosen;
			tabs.forEach((tab, i) => {
				tab.setAttribute("aria-selected", String(i === chosen));
				tab.tabIndex = i === chosen ? 0 : -1;
			});
			panels.forEach((panel, i) => panel.toggle(i === chosen));
		};
		tabs.forEach((tab, i) => {
			tab.addEventListener("click", () => show(i));
			tab.addEventListener("keydown", (event) => {
				const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
				if (!step) return;
				event.preventDefault();
				event.stopPropagation();
				const next = (i + step + tabs.length) % tabs.length;
				show(next);
				tabs[next].focus();
			});
		});
		show(this.tab < images.length ? this.tab : 0);
	}

	private findImage(value: string): string | null {
		const { app } = this.plugin;
		const path = parseLink(value)?.path ?? value;
		const file = app.metadataCache.getFirstLinkpathDest(path, this.sourcePath);
		if (file instanceof TFile) return app.vault.getResourcePath(file);
		return /^https?:\/\//.test(path) ? path : null;
	}

	private drawImage(box: HTMLElement, { value, src }: Picture): HTMLElement {
		const link = parseLink(value);
		const figure = box.createEl("figure", { cls: "cinfobox-image" });
		if (src) figure.createEl("img", { attr: { src, alt: link?.text ?? "" } });
		else figure.createDiv({ cls: "cinfobox-error", text: `Image not found: ${link?.path ?? value}` });
		if (link?.text) figure.createEl("figcaption", { text: link.text });
		return figure;
	}

	private drawSection(box: HTMLElement, section: Section): HTMLElement {
		const key = `${this.sourcePath}\n${section.title}`;
		const details = box.createEl("details", { cls: "cinfobox-section" });
		details.open = this.plugin.openSections.get(key) ?? !section.closed;
		const summary = details.createEl("summary");
		// Only what's done by hand: "toggle" also comes when the box is drawn. The click is before it opens or closes.
		summary.addEventListener("click", () => this.plugin.openSections.set(key, !details.open));
		this.drawValue(summary, section.title);
		return details.createDiv({ cls: "cinfobox-rows" });
	}

	private drawValue(parent: HTMLElement, value: unknown) {
		const text = typeof value === "object" ? JSON.stringify(value) : String(value);
		// Links can sit inside other text, such as "[[Druid]] of the [[Moon]]".
		for (const part of text.split(/(\[\[[^\]]+\]\])/)) {
			const link = parseLink(part);
			if (link) this.drawLink(parent, link.path, link.text || link.path);
			else if (part) parent.appendText(part);
		}
	}

	private drawLink(parent: HTMLElement, path: string, text: string) {
		const { app } = this.plugin;
		const link = parent.createEl("a", {
			cls: "internal-link",
			text,
			href: path,
			attr: { "data-href": path },
		});
		const target = path.split("#")[0];
		if (target && !app.metadataCache.getFirstLinkpathDest(target, this.sourcePath)) link.addClass("is-unresolved");

		const open = (event: MouseEvent) => {
			event.preventDefault();
			// Reading view would otherwise open the link a second time.
			event.stopPropagation();
			void app.workspace.openLinkText(path, this.sourcePath, Keymap.isModEvent(event));
		};
		link.addEventListener("click", open);
		link.addEventListener("auxclick", (event) => {
			if (event.button === 1) open(event);
		});
		link.addEventListener("mouseover", (event) => {
			event.stopPropagation();
			app.workspace.trigger("hover-link", {
				event,
				source: "preview",
				hoverParent: this,
				targetEl: link,
				linktext: path,
				sourcePath: this.sourcePath,
			});
		});
	}
}
