import { AbstractInputSuggest, debounce, normalizePath, Plugin, PluginSettingTab, Setting } from "obsidian";
import type { App, TFolder } from "obsidian";
import { Infobox } from "./box";
import { loadDesigns, type Design } from "./designs";
import { importDesigns } from "./import";

const DEFAULT_FOLDER = "Infobox designs";

export default class InfoboxPlugin extends Plugin {
	designFolder = DEFAULT_FOLDER;
	designs: Design[] = [];
	designErrors: string[] = [];
	boxes = new Set<Infobox>();
	/** Which sections were opened or closed by hand. Forgotten when Obsidian closes. */
	openSections = new Map<string, boolean>();

	async onload() {
		const saved = (await this.loadData()) as { designFolder?: string } | null;
		this.designFolder = saved?.designFolder || DEFAULT_FOLDER;

		this.addSettingTab(new InfoboxSettings(this.app, this));
		this.registerMarkdownCodeBlockProcessor("infobox", (code, el, ctx) => {
			ctx.addChild(new Infobox(el, this, ctx.sourcePath, code));
		});

		this.app.workspace.onLayoutReady(() => {
			void this.reloadDesigns();
			const reload = debounce(() => void this.reloadDesigns(), 300, true);
			const check = (path: string) => {
				if (path.startsWith(`${this.designFolder}/`)) reload();
			};
			const { vault } = this.app;
			this.registerEvent(vault.on("create", (file) => check(file.path)));
			this.registerEvent(vault.on("modify", (file) => check(file.path)));
			this.registerEvent(vault.on("delete", (file) => check(file.path)));
			this.registerEvent(
				vault.on("rename", (file, oldPath) => {
					check(file.path);
					check(oldPath);
				}),
			);
		});
	}

	async reloadDesigns() {
		const { designs, errors } = await loadDesigns(this.app, this.designFolder);
		this.designs = designs;
		this.designErrors = errors;
		for (const error of errors) console.warn(`Campaign Infobox: ${error}`);
		for (const box of this.boxes) box.draw(true);
	}

	async setDesignFolder(value: string) {
		const path = value.trim() ? normalizePath(value.trim()) : "";
		this.designFolder = path && path !== "/" ? path : DEFAULT_FOLDER;
		await this.saveData({ designFolder: this.designFolder });
		await this.reloadDesigns();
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

		new Setting(containerEl)
			.setName("Design folder")
			.setDesc("The folder in your vault that holds the infobox designs, one note each.")
			.addText((text) => {
				text.setPlaceholder(DEFAULT_FOLDER).setValue(plugin.designFolder);
				text.onChange((value) => void plugin.setDesignFolder(value));
				new FolderSuggest(this.app, text.inputEl, (path) => {
					text.setValue(path);
					void plugin.setDesignFolder(path);
				});
			});

		new Setting(containerEl)
			.setName("Import designs")
			.setDesc("Download the design notes from the plugin's GitHub repo into the design folder. It asks before replacing any of yours.")
			.addButton((button) =>
				button.setButtonText("Import").onClick(async () => {
					button.setDisabled(true);
					await importDesigns(this.app, plugin.designFolder);
					await plugin.reloadDesigns();
					this.display();
				}),
			);

		const status = containerEl.createDiv({ cls: "setting-item-description" });
		status.createEl("p", {
			text: plugin.designs.length
				? `Designs in use: ${plugin.designs.map((design) => design.name).join(", ")}.`
				: "No designs in this folder yet.",
		});
		if (plugin.designErrors.length) {
			status.createEl("p", { text: "These notes couldn't be read as designs:" });
			const list = status.createEl("ul");
			for (const error of plugin.designErrors) list.createEl("li", { text: error });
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
