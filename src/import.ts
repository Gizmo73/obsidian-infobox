import { Modal, normalizePath, Notice, requestUrl, Setting, TFile } from "obsidian";
import type { App } from "obsidian";

const REPO = "Gizmo73/obsidian-infobox";

interface RepoFile {
	name: string;
	type: string;
	download_url: string;
}

/** Downloads every design in the repo's `designs` folder, as of the latest commit. */
async function downloadDesigns(): Promise<{ name: string; text: string }[]> {
	const api = `https://api.github.com/repos/${REPO}`;
	// Asking for one exact commit avoids GitHub's cached copies of `main`.
	const commit = (await requestUrl(`${api}/commits/main`)).json.sha as string;
	const files = (await requestUrl(`${api}/contents/designs?ref=${commit}`)).json as RepoFile[];
	return Promise.all(
		files
			.filter((file) => file.type === "file" && /^[^\\/]+\.md$/.test(file.name))
			.map(async (file) => ({ name: file.name, text: (await requestUrl(file.download_url)).text })),
	);
}

export async function importDesigns(app: App, folder: string) {
	try {
		const downloaded = await downloadDesigns();
		if (!app.vault.getAbstractFileByPath(folder)) await app.vault.createFolder(folder);

		let added = 0;
		const different: { file: TFile; text: string }[] = [];
		for (const { name, text } of downloaded) {
			const path = normalizePath(`${folder}/${name}`);
			const file = app.vault.getAbstractFileByPath(path);
			if (!file) {
				await app.vault.create(path, text);
				added++;
			} else if (file instanceof TFile && (await app.vault.read(file)) !== text) {
				different.push({ file, text });
			}
		}

		new Notice(
			added ? `Added ${added} infobox design${added === 1 ? "" : "s"} to ${folder}.` : "No new infobox designs to add.",
		);
		if (different.length) new ReplaceModal(app, different).open();
	} catch (error) {
		console.error("Campaign Infobox: import failed", error);
		new Notice(`Couldn't import the infobox designs: ${(error as Error).message}`);
	}
}

/** Designs may have been edited in the vault, so they're only replaced on request. */
class ReplaceModal extends Modal {
	constructor(
		app: App,
		private different: { file: TFile; text: string }[],
	) {
		super(app);
	}

	onOpen() {
		this.setTitle("Replace your designs?");
		this.contentEl.createEl("p", {
			text: "These designs in your vault are different from the ones in the repo. Replacing them loses any changes you've made.",
		});
		const list = this.contentEl.createEl("ul");
		for (const { file } of this.different) list.createEl("li", { text: file.basename });
		new Setting(this.contentEl)
			.addButton((button) => button.setButtonText("Keep mine").setCta().onClick(() => this.close()))
			.addButton((button) =>
				button
					.setButtonText("Replace")
					.setWarning()
					.onClick(async () => {
						this.close();
						for (const { file, text } of this.different) await this.app.vault.modify(file, text);
						new Notice(`Replaced ${this.different.length} infobox design${this.different.length === 1 ? "" : "s"}.`);
					}),
			);
	}

	onClose() {
		this.contentEl.empty();
	}
}
