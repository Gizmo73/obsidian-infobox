import { AbstractInputSuggest, debounce, normalizePath, Plugin, PluginSettingTab, Setting } from "obsidian";
import type { App, TFolder } from "obsidian";
import { Infobox } from "./box";
import { ConvertModal } from "./convert-modal";
import { Converter } from "./converter";
import { loadDesigns, type Design } from "./designs";
import { importDesigns } from "./import";

const DEFAULTS = { designFolder: "Infobox designs", yearNote: "Vault Hub" };

export default class InfoboxPlugin extends Plugin {
	settings = { ...DEFAULTS };
	designs: Design[] = [];
	designErrors: string[] = [];
	boxes = new Set<Infobox>();
	/** Which sections were opened or closed by hand. Forgotten when Obsidian closes. */
	openSections = new Map<string, boolean>();

	async onload() {
		this.settings = { ...DEFAULTS, ...(await this.loadData()) };

		this.addSettingTab(new InfoboxSettings(this.app, this));
		this.registerMarkdownCodeBlockProcessor("infobox", (code, el, ctx) => {
			ctx.addChild(new Infobox(el, this, ctx.sourcePath, code));
		});

		this.addCommand({
			id: "convert-old-infoboxes",
			name: "Convert old infoboxes",
			callback: () => this.openConverter(),
		});

		this.app.workspace.onLayoutReady(() => {
			void this.reloadDesigns();
			const reload = debounce(() => void this.reloadDesigns(), 300, true);
			const check = (path: string) => {
				if (path.startsWith(`${this.settings.designFolder}/`)) reload();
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

	openConverter() {
		const folder = `${this.manifest.dir ?? `${this.app.vault.configDir}/plugins/${this.manifest.id}`}/conversions`;
		new ConvertModal(this.app, new Converter(this.app, folder), this.designs, this.settings.designFolder).open();
	}

	async reloadDesigns() {
		const { designs, errors } = await loadDesigns(this.app, this.settings.designFolder);
		this.designs = designs;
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
				text.setPlaceholder(DEFAULTS.designFolder).setValue(plugin.settings.designFolder);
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
					await importDesigns(this.app, plugin.settings.designFolder);
					await plugin.reloadDesigns();
					this.display();
				}),
			);

		new Setting(containerEl)
			.setName("Campaign years note")
			.setDesc("The note with the current year of each campaign, in properties such as year-LiS. The ending matches the campaign's tag.")
			.addText((text) =>
				text
					.setPlaceholder(DEFAULTS.yearNote)
					.setValue(plugin.settings.yearNote)
					.onChange((value) => void plugin.setYearNote(value)),
			);

		new Setting(containerEl)
			.setName("Convert old infoboxes")
			.setDesc("Swap the old infobox callouts for the new block, one type of note at a time. You see the changes first, and can undo them.")
			.addButton((button) => button.setButtonText("Open").onClick(() => plugin.openConverter()));

		const status = containerEl.createDiv({ cls: "setting-item-description" });
		status.createEl("p", {
			text: plugin.designs.length
				? `Designs in use: ${plugin.designs.map((design) => design.name).join(", ")}.`
				: "No designs in this folder yet.",
		});
		if (plugin.designErrors.length) {
			status.createEl("p", { text: "Problems in your designs:" });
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
