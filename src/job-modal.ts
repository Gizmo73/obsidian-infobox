import { Modal, Notice, Setting, type App, type TFile } from "obsidian";
import type { Converter, Group, Progress, Ready, Result } from "./converter";
import type { Job } from "./jobs";

const count = (number: number) => `${number} note${number === 1 ? "" : "s"}`;

/** Shows what a job would change, one type of note at a time, and does it when asked. */
export class JobModal extends Modal {
	private groups = new Map<string, Group>();
	private type = "";

	constructor(
		app: App,
		private converter: Converter,
		private job: Job,
		private hasDesigns: boolean,
	) {
		super(app);
	}

	onOpen() {
		this.setTitle(this.job.title);
		this.modalEl.addClass("cinfobox-convert");
		void this.refresh();
	}

	onClose() {
		this.contentEl.empty();
	}

	/** Replaces the window's contents with a message, which is updated as the work goes on. */
	private busy(message: string): Progress {
		this.contentEl.empty();
		const line = this.contentEl.createEl("p", { text: message });
		return (done, total) => line.setText(`${message} ${done} of ${total}`);
	}

	private async refresh() {
		const { job } = this;
		if (job.needsDesigns && !this.hasDesigns) {
			this.contentEl.setText("There are no infobox designs yet. Import them in the settings first.");
			return;
		}
		this.groups = await job.find(this.busy("Looking through your notes…"));
		const last = await this.converter.last();
		if (!this.groups.has(this.type)) this.type = this.groups.size === 1 ? [...this.groups.keys()][0] : "";

		const { contentEl } = this;
		contentEl.empty();
		contentEl.createEl("p", { text: `${job.intro} Back up your vault first.` });

		if (last) {
			const { path, saved } = last;
			new Setting(contentEl)
				.setName("Undo the last change")
				.setDesc(`${saved.type}, ${count(saved.notes.length)}. Notes you've edited since are left alone.`)
				.addButton((button) =>
					button.setButtonText("Undo").onClick(() =>
						this.work("Undoing…", "Undid", (progress) => this.converter.undo(path, saved, progress)),
					),
				);
		}
		if (!this.groups.size) {
			contentEl.createEl("p", { text: job.nothing });
			return;
		}

		const { choice } = job;
		if (choice) {
			new Setting(contentEl).setName(choice.name).addDropdown((dropdown) => {
				for (const option of choice.options) dropdown.addOption(option, option);
				dropdown.setValue(choice.value).onChange((value) => {
					choice.value = value;
					void this.refresh();
				});
			});
		}
		const body = createDiv();
		new Setting(contentEl).setName("Type of note").addDropdown((dropdown) => {
			dropdown.addOption("", "Choose a type");
			for (const [name, { ready, unsure }] of this.groups) {
				dropdown.addOption(name, `${name} (${ready.length + unsure.length})`);
			}
			dropdown.setValue(this.type).onChange((name) => {
				this.type = name;
				this.showType(body);
			});
		});
		contentEl.append(body);
		this.showType(body);
	}

	private showType(body: HTMLElement) {
		body.empty();
		const group = this.groups.get(this.type);
		if (!group) return;

		if (group.unsure.length) {
			body.createEl("h4", { text: `${count(group.unsure.length)} to check by hand` });
			body.createEl("p", { cls: "setting-item-description", text: "These won't be changed." });
			const list = body.createEl("ul");
			for (const { file, reason } of group.unsure) {
				const item = list.createEl("li");
				this.link(item, file);
				item.appendText(`: ${reason}`);
			}
		}
		if (!group.ready.length) return;

		const chosen = new Set(group.ready);
		body.createEl("h4", { text: `${count(group.ready.length)} ready` });
		body.createEl("p", { cls: "setting-item-description", text: "Select a note's name to see its changes." });
		const boxes: HTMLInputElement[] = [];
		const update = () => {
			convert.setText(`${this.job.verb[0]} ${count(chosen.size)}`);
			convert.disabled = !chosen.size;
			all.checked = chosen.size === group.ready.length;
			all.indeterminate = chosen.size > 0 && !all.checked;
		};

		const allLabel = body.createEl("label", { cls: "cinfobox-convert-all" });
		const all = allLabel.createEl("input", { type: "checkbox" });
		allLabel.appendText("All");
		all.addEventListener("change", () => {
			for (const [i, note] of group.ready.entries()) {
				boxes[i].checked = all.checked;
				if (all.checked) chosen.add(note);
				else chosen.delete(note);
			}
			update();
		});

		const list = body.createDiv({ cls: "cinfobox-convert-list" });
		for (const note of group.ready) {
			const row = list.createDiv({ cls: "cinfobox-convert-note" });
			const box = row.createEl("input", { type: "checkbox", attr: { "aria-label": note.file.basename } });
			box.checked = true;
			boxes.push(box);
			box.addEventListener("change", () => {
				if (box.checked) chosen.add(note);
				else chosen.delete(note);
				update();
			});
			const details = row.createEl("details");
			details.createEl("summary", { text: note.file.path });
			details.addEventListener("toggle", () => this.showChanges(details, note), { once: true });
		}

		const buttons = body.createDiv({ cls: "modal-button-container" });
		const convert = buttons.createEl("button", { cls: "mod-cta" });
		convert.addEventListener("click", () => {
			const notes = group.ready.filter((note) => chosen.has(note));
			const { job } = this;
			const type = job.describe(this.type);
			void this.work("Changing notes…", job.verb[1], (progress) => this.converter.run(type, notes, progress));
		});
		update();
	}

	private showChanges(details: HTMLElement, { text, edits }: Ready) {
		const changes = details.createEl("pre");
		for (const { start, end, insert } of edits) {
			const removed = end > start && text.slice(start, end).replace(/\r/g, "").replace(/\n$/, "");
			if (removed !== false) for (const line of removed.split("\n")) changes.createDiv({ cls: "cinfobox-removed", text: `- ${line}` });
			if (insert) for (const line of insert.replace(/\r?\n$/, "").split(/\r?\n/)) changes.createDiv({ cls: "cinfobox-added", text: `+ ${line}` });
		}
	}

	private link(parent: HTMLElement, file: TFile) {
		const link = parent.createEl("a", { text: file.basename, href: "#" });
		link.addEventListener("click", (event) => {
			event.preventDefault();
			this.close();
			void this.app.workspace.getLeaf("tab").openFile(file);
		});
	}

	private async work(message: string, finished: string, job: (progress: Progress) => Promise<Result>) {
		try {
			const { done, skipped } = await job(this.busy(message));
			const left = skipped.length ? ` Left ${count(skipped.length)} alone, as they'd changed or moved: ${skipped.slice(0, 5).join(", ")}${skipped.length > 5 ? " and more" : ""}.` : "";
			if (skipped.length) console.warn("Campaign Infobox: notes left alone", skipped);
			new Notice(`${finished} ${count(done)}.${left}`, skipped.length ? 0 : undefined);
		} catch (error) {
			console.error("Campaign Infobox: changing notes failed", error);
			new Notice(`That didn't work: ${(error as Error).message}`, 0);
		}
		// Gives Obsidian a moment to read the changed notes.
		await new Promise((resolve) => window.setTimeout(resolve, 500));
		if (this.contentEl.isConnected) await this.refresh();
	}
}
