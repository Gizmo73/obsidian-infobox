import { AbstractInputSuggest, debounce, FuzzySuggestModal, normalizePath, Notice, Plugin, PluginSettingTab, Setting, TFile } from "obsidian";
import type { App, Editor, TFolder } from "obsidian";
import { Infobox } from "./box";
import { BUILT_IN } from "./built-in";
import { loadDesigns, matchDesign, type Design } from "./designs";
import { placeInfobox } from "./insert";

const DEFAULTS = { designFolder: "Infobox designs", yearNote: "Vault Hub" };

export default class InfoboxPlugin extends Plugin {
	settings = { ...DEFAULTS };
	designs: Design[] = [];
	/** The names of those from the design folder. */
	ownDesigns: string[] = [];
	designErrors: string[] = [];
	boxes = new Set<Infobox>();
	/** Which sections were opened or closed by hand. Forgotten when Obsidian closes. */
	openSections = new Map<string, boolean>();

	async onload() {
		const saved = ((await this.loadData()) ?? {}) as Partial<typeof DEFAULTS>;
		this.settings = {
			designFolder: saved.designFolder ?? DEFAULTS.designFolder,
			yearNote: saved.yearNote ?? DEFAULTS.yearNote,
		};

		this.addSettingTab(new InfoboxSettings(this.app, this));
		this.registerMarkdownCodeBlockProcessor("infobox", (code, el, ctx) => {
			ctx.addChild(new Infobox(el, this, ctx.sourcePath, code));
		});

		this.addCommand({
			id: "insert-infobox",
			name: "Insert infobox",
			editorCallback: (editor, { file }) => this.insertInfobox(editor, file),
		});

		this.app.workspace.onLayoutReady(() => {
			void this.reloadDesigns();
			const reload = debounce(() => void this.reloadDesigns(), 300, true);
			const check = (path: string) => {
				if (path.startsWith(`${this.settings.designFolder}/`)) reload();
			};
			const { vault } = this.app;
			// An image a box couldn't find may have arrived, such as from another device.
			const retry = debounce(() => {
				for (const box of this.boxes) box.retryImages();
			}, 500, true);
			this.registerEvent(
				vault.on("create", (file) => {
					check(file.path);
					retry();
				}),
			);
			this.registerEvent(vault.on("modify", (file) => check(file.path)));
			this.registerEvent(vault.on("delete", (file) => check(file.path)));
			this.registerEvent(
				vault.on("rename", (file, oldPath) => {
					check(file.path);
					check(oldPath);
					for (const box of this.boxes) box.renamed(oldPath, file.path);
					retry();
				}),
			);
		});
	}

	/** Without a design for the note's tags, it asks which one to use. */
	private insertInfobox(editor: Editor, file: TFile | null) {
		const insert = (design?: string) => {
			const { at, text } = placeInfobox(editor.getValue(), design);
			const from = editor.offsetToPos(at);
			if (text) editor.replaceRange(text, from);
			else {
				new Notice("This note has an infobox already.");
				editor.setCursor(from);
				editor.scrollIntoView({ from, to: from }, true);
			}
		};
		const properties = (file && this.app.metadataCache.getFileCache(file)?.frontmatter) ?? {};
		if (!placeInfobox(editor.getValue()).text || matchDesign(this.designs, properties)) insert();
		else new DesignModal(this.app, this.designs, (design) => insert(design.name)).open();
	}

	/** Puts a built-in design in the design folder, if it isn't there yet, and opens it. */
	async editDesign(name: string) {
		const { vault, workspace } = this.app;
		const folder = this.settings.designFolder;
		const path = normalizePath(`${folder}/${name}.md`);
		try {
			let file = vault.getAbstractFileByPath(path);
			if (!file) {
				if (!vault.getAbstractFileByPath(folder)) await vault.createFolder(folder);
				file = await vault.create(path, BUILT_IN[name]);
			}
			if (file instanceof TFile) await workspace.getLeaf("tab").openFile(file);
			return true;
		} catch (error) {
			new Notice(`Couldn't add the design to ${folder}: ${(error as Error).message}`);
			return false;
		}
	}

	async reloadDesigns() {
		const { designs, own, errors } = await loadDesigns(this.app, this.settings.designFolder);
		this.designs = designs;
		this.ownDesigns = own;
		this.designErrors = errors;
		for (const error of errors) console.warn(`Campaign Infobox: ${error}`);
		for (const box of this.boxes) box.draw(true);
	}

	async setDesignFolder(value: string) {
		const path = value.trim() ? normalizePath(value.trim()) : "";
		this.settings.designFolder = path && path !== "/" ? path : DEFAULTS.designFolder;
		await this.saveData(this.settings);
		await this.reloadDesigns();
	}

	async setYearNote(value: string) {
		this.settings.yearNote = value.trim().replace(/\.md$/, "") || DEFAULTS.yearNote;
		await this.saveData(this.settings);
		for (const box of this.boxes) box.draw();
	}
}

class DesignModal extends FuzzySuggestModal<Design> {
	constructor(
		app: App,
		private designs: Design[],
		private choose: (design: Design) => void,
	) {
		super(app);
		this.setPlaceholder("What is this note about?");
	}

	getItems() {
		return this.designs;
	}

	getItemText(design: Design) {
		return design.name;
	}

	onChooseItem(design: Design) {
		this.choose(design);
	}
}

class InfoboxSettings extends PluginSettingTab {
	constructor(
		app: App,
		private plugin: InfoboxPlugin,
	) {
		super(app, plugin);
	}

	display() {
		const { containerEl, plugin } = this;
		containerEl.empty();

		// Not on every key: each change reads the folder again.
		const setFolder = debounce(async (value: string) => {
			await plugin.setDesignFolder(value);
			this.showDesigns(status);
		}, 500, true);
		new Setting(containerEl)
			.setName("Design folder")
			.setDesc("Where your own designs are, one note each. They're used instead of the built-in ones with the same name or tag. It can be empty.")
			.addText((text) => {
				text.setPlaceholder(DEFAULTS.designFolder).setValue(plugin.settings.designFolder);
				text.onChange((value) => setFolder(value));
				new FolderSuggest(this.app, text.inputEl, (path) => {
					text.setValue(path);
					setFolder(path);
				});
			});

		let name = Object.keys(BUILT_IN)[0];
		new Setting(containerEl)
			.setName("Change a design")
			.setDesc("Opens the design's note. A built-in design is copied to your design folder first.")
			.addDropdown((dropdown) => {
				for (const design of Object.keys(BUILT_IN)) dropdown.addOption(design, design);
				dropdown.setValue(name).onChange((value) => (name = value));
			})
			.addButton((button) =>
				button.setButtonText("Edit").onClick(async () => {
					if (await plugin.editDesign(name)) (this.app as unknown as { setting?: { close(): void } }).setting?.close();
				}),
			);

		new Setting(containerEl)
			.setName("Campaign years note")
			.setDesc("For ages: the note with the current year of each campaign, in properties such as year-LiS. The ending matches the campaign's tag.")
			.addText((text) =>
				text
					.setPlaceholder(DEFAULTS.yearNote)
					.setValue(plugin.settings.yearNote)
					.onChange((value) => void plugin.setYearNote(value)),
			);

		const status = containerEl.createDiv({ cls: "setting-item-description" });
		this.showDesigns(status);
	}

	private showDesigns(status: HTMLElement) {
		const { designs, ownDesigns, designErrors } = this.plugin;
		const builtIn = designs.map((design) => design.name).filter((name) => !ownDesigns.includes(name));
		status.empty();
		if (ownDesigns.length) status.createEl("p", { text: `Your designs: ${[...ownDesigns].sort().join(", ")}.` });
		if (builtIn.length) status.createEl("p", { text: `Built-in designs in use: ${builtIn.sort().join(", ")}.` });
		if (designErrors.length) {
			status.createEl("p", { text: "Problems in your designs:" });
			const list = status.createEl("ul");
			for (const error of designErrors) list.createEl("li", { text: error });
		}
	}
}

class FolderSuggest extends AbstractInputSuggest<TFolder> {
	constructor(
		app: App,
		input: HTMLInputElement,
		private choose: (path: string) => void,
	) {
		super(app, input);
	}

	getSuggestions(query: string) {
		const wanted = query.toLowerCase();
		return this.app.vault.getAllFolders().filter((folder) => folder.path.toLowerCase().includes(wanted));
	}

	renderSuggestion(folder: TFolder, el: HTMLElement) {
		el.setText(folder.path);
	}

	selectSuggestion(folder: TFolder) {
		this.choose(folder.path);
		this.close();
	}
}
