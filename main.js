"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/main.ts
var main_exports = {};
__export(main_exports, {
  default: () => InfoboxPlugin
});
module.exports = __toCommonJS(main_exports);
var import_obsidian4 = require("obsidian");

// src/box.ts
var import_obsidian = require("obsidian");
var isEmpty = (value) => value == null || value === "" || Array.isArray(value) && value.every(isEmpty);
function parseLink(value) {
  const match = typeof value === "string" && value.trim().match(/^!?\[\[([^\]|]+)(?:\|([^\]]*))?\]\]$/);
  return match ? { path: match[1].trim(), text: (match[2] ?? "").trim() } : null;
}
var Infobox = class extends import_obsidian.MarkdownRenderChild {
  constructor(container, plugin, sourcePath, code) {
    super(container);
    this.plugin = plugin;
    this.sourcePath = sourcePath;
    this.code = code;
    this.drawn = "";
    /** Other notes whose properties this box shows. */
    this.readsFrom = /* @__PURE__ */ new Set();
  }
  onload() {
    this.plugin.boxes.add(this);
    this.registerEvent(
      this.plugin.app.metadataCache.on("changed", (file) => {
        if (file.path === this.sourcePath || this.readsFrom.has(file.path)) this.draw();
      })
    );
    this.draw();
  }
  onunload() {
    this.plugin.boxes.delete(this);
  }
  properties(path) {
    return this.plugin.app.metadataCache.getCache(path)?.frontmatter ?? {};
  }
  findDesign(properties) {
    const { designs } = this.plugin;
    let wanted;
    try {
      wanted = (0, import_obsidian.parseYaml)(this.code)?.design;
    } catch {
      return "The text in this infobox block isn't valid YAML.";
    }
    if (wanted) {
      const name = String(wanted).toLowerCase();
      return designs.find((d) => d.name.toLowerCase() === name) ?? `There's no infobox design called "${wanted}".`;
    }
    if (!designs.length) return "No infobox designs found. Import them in the Campaign Infobox settings.";
    const tags = ((0, import_obsidian.parseFrontMatterTags)(properties) ?? []).map((tag) => tag.slice(1).toLowerCase());
    return designs.find((d) => tags.includes(d.tag.toLowerCase())) ?? "No infobox design matches this note's tags.";
  }
  read(source, own) {
    if (source.note) {
      const file = this.plugin.app.metadataCache.getFirstLinkpathDest(source.note, this.sourcePath);
      if (!file) return null;
      this.readsFrom.add(file.path);
      return this.properties(file.path)[source.field ?? ""];
    }
    if (source.field) return own[source.field];
    if (source.or) {
      const values = [source.or].flat().map((field) => own[field]).filter((v) => !isEmpty(v));
      return values.length > 1 ? values.join(" ") : values[0];
    }
    return null;
  }
  /** Skips the work when nothing the box shows has changed, unless `force` is set. */
  draw(force = false) {
    const own = this.properties(this.sourcePath);
    const design = this.findDesign(own);
    this.readsFrom.clear();
    if (typeof design === "string") {
      this.drawn = "";
      this.containerEl.empty();
      this.containerEl.createDiv({ cls: "cinfobox-message", text: design });
      return;
    }
    const image = this.pickImage(design, own);
    const sections = design.sections.map((section) => ({
      section,
      rows: section.rows.map((row) => ({
        label: row.label,
        later: !!row.source.formula,
        value: this.read(row.source, own)
      })).filter((row) => row.later || !isEmpty(row.value))
    })).filter(({ rows }) => rows.length > 0);
    const drawn = JSON.stringify([design.name, image, sections]);
    if (!force && drawn === this.drawn) return;
    this.drawn = drawn;
    this.containerEl.empty();
    const box = this.containerEl.createDiv({ cls: "cinfobox" });
    if (image) this.drawImage(box, image);
    for (const { section, rows } of sections) {
      const table = this.drawSection(box, section);
      for (const row of rows) {
        const line = table.createDiv({ cls: "cinfobox-row" });
        line.createDiv({ cls: "cinfobox-label", text: row.label });
        const cell = line.createDiv({ cls: "cinfobox-value" });
        if (row.later) cell.createSpan({ cls: "cinfobox-later", text: "Not built yet" });
        else for (const value of [row.value].flat()) if (!isEmpty(value)) this.drawValue(cell.createDiv(), value);
      }
    }
  }
  /** The first real image, or else the first placeholder. */
  pickImage(design, own) {
    const images = design.images.map(({ field }) => own[field]).filter((value) => typeof value === "string" && value !== "");
    const isPlaceholder = (value) => /^placeholder/i.test((parseLink(value)?.path ?? value).split("/").pop() ?? "");
    return images.find((value) => !isPlaceholder(value)) ?? images[0] ?? null;
  }
  drawImage(box, value) {
    const { app } = this.plugin;
    const link = parseLink(value);
    const path = link?.path ?? value;
    const file = app.metadataCache.getFirstLinkpathDest(path, this.sourcePath);
    const src = file instanceof import_obsidian.TFile ? app.vault.getResourcePath(file) : /^https?:\/\//.test(path) ? path : null;
    const figure = box.createEl("figure", { cls: "cinfobox-image" });
    if (src) figure.createEl("img", { attr: { src, alt: link?.text ?? "" } });
    else figure.createDiv({ cls: "cinfobox-later", text: `Image not found: ${path}` });
    if (link?.text) figure.createEl("figcaption", { text: link.text });
  }
  drawSection(box, section) {
    const key = `${this.sourcePath}
${section.title}`;
    const details = box.createEl("details", { cls: "cinfobox-section" });
    details.open = this.plugin.openSections.get(key) ?? !section.closed;
    details.addEventListener("toggle", () => this.plugin.openSections.set(key, details.open));
    this.drawValue(details.createEl("summary"), section.title);
    return details.createDiv({ cls: "cinfobox-rows" });
  }
  drawValue(parent, value) {
    const text = typeof value === "object" ? JSON.stringify(value) : String(value);
    for (const part of text.split(/(\[\[[^\]]+\]\])/)) {
      const link = parseLink(part);
      if (link) this.drawLink(parent, link.path, link.text || link.path);
      else if (part) parent.appendText(part);
    }
  }
  drawLink(parent, path, text) {
    const { app } = this.plugin;
    const link = parent.createEl("a", {
      cls: "internal-link",
      text,
      href: path,
      attr: { "data-href": path }
    });
    const target = path.split("#")[0];
    if (target && !app.metadataCache.getFirstLinkpathDest(target, this.sourcePath)) link.addClass("is-unresolved");
    const open = (event) => {
      event.preventDefault();
      event.stopPropagation();
      void app.workspace.openLinkText(path, this.sourcePath, import_obsidian.Keymap.isModEvent(event));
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
        sourcePath: this.sourcePath
      });
    });
  }
};

// src/designs.ts
var import_obsidian2 = require("obsidian");
function pair(entry, where) {
  if (typeof entry === "string") return [entry, null];
  if (entry && typeof entry === "object") {
    const pairs = Object.entries(entry);
    if (pairs.length === 1) return pairs[0];
  }
  throw new Error(`Each line in ${where} needs one name and one value`);
}
function list(value, where) {
  if (value == null) return [];
  if (!Array.isArray(value)) throw new Error(`${where} should be a list`);
  return value;
}
function parseDesign(name, text) {
  const block = text.match(/^```ya?ml[ \t]*\r?\n([\s\S]*?)^```/m);
  if (!block) throw new Error("No yaml block found");
  const raw = (0, import_obsidian2.parseYaml)(block[1]);
  if (!raw || typeof raw.tag !== "string") throw new Error("It needs a tag");
  return {
    name,
    order: typeof raw.order === "number" ? raw.order : 100,
    tag: raw.tag.replace(/^#/, ""),
    images: list(raw.images, "images").map((entry) => {
      const [field, tab] = pair(entry, "images");
      return { field, tab: tab == null ? "" : String(tab) };
    }),
    sections: list(raw.sections, "sections").map((entry) => {
      const [heading, rows] = pair(entry, "sections");
      return {
        title: heading.replace(/[-+]$/, "").trim(),
        closed: heading.endsWith("-"),
        rows: list(rows, heading).map((row) => {
          const [label, source] = pair(row, heading);
          if (source && typeof source === "object") {
            return { label, source };
          }
          return { label, source: { field: source == null ? label : String(source) } };
        })
      };
    })
  };
}
async function loadDesigns(app, folderPath) {
  const designs = [];
  const errors = [];
  const folder = app.vault.getAbstractFileByPath((0, import_obsidian2.normalizePath)(folderPath));
  if (folder instanceof import_obsidian2.TFolder) {
    for (const file of folder.children) {
      if (!(file instanceof import_obsidian2.TFile) || file.extension !== "md") continue;
      try {
        designs.push(parseDesign(file.basename, await app.vault.cachedRead(file)));
      } catch (error) {
        errors.push(`${file.basename}: ${error.message}`);
      }
    }
  }
  designs.sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
  return { designs, errors };
}

// src/import.ts
var import_obsidian3 = require("obsidian");
var REPO = "Gizmo73/obsidian-infobox";
async function downloadDesigns() {
  const api = `https://api.github.com/repos/${REPO}`;
  const commit = (await (0, import_obsidian3.requestUrl)(`${api}/commits/main`)).json.sha;
  const files = (await (0, import_obsidian3.requestUrl)(`${api}/contents/designs?ref=${commit}`)).json;
  return Promise.all(
    files.filter((file) => file.type === "file" && /^[^\\/]+\.md$/.test(file.name)).map(async (file) => ({ name: file.name, text: (await (0, import_obsidian3.requestUrl)(file.download_url)).text }))
  );
}
async function importDesigns(app, folder) {
  try {
    const downloaded = await downloadDesigns();
    if (!app.vault.getAbstractFileByPath(folder)) await app.vault.createFolder(folder);
    let added = 0;
    const different = [];
    for (const { name, text } of downloaded) {
      const path = (0, import_obsidian3.normalizePath)(`${folder}/${name}`);
      const file = app.vault.getAbstractFileByPath(path);
      if (!file) {
        await app.vault.create(path, text);
        added++;
      } else if (file instanceof import_obsidian3.TFile && await app.vault.read(file) !== text) {
        different.push({ file, text });
      }
    }
    new import_obsidian3.Notice(
      added ? `Added ${added} infobox design${added === 1 ? "" : "s"} to ${folder}.` : "No new infobox designs to add."
    );
    if (different.length) new ReplaceModal(app, different).open();
  } catch (error) {
    console.error("Campaign Infobox: import failed", error);
    new import_obsidian3.Notice(`Couldn't import the infobox designs: ${error.message}`);
  }
}
var ReplaceModal = class extends import_obsidian3.Modal {
  constructor(app, different) {
    super(app);
    this.different = different;
  }
  onOpen() {
    this.setTitle("Replace your designs?");
    this.contentEl.createEl("p", {
      text: "These designs in your vault are different from the ones in the repo. Replacing them loses any changes you've made."
    });
    const list2 = this.contentEl.createEl("ul");
    for (const { file } of this.different) list2.createEl("li", { text: file.basename });
    new import_obsidian3.Setting(this.contentEl).addButton((button) => button.setButtonText("Keep mine").setCta().onClick(() => this.close())).addButton(
      (button) => button.setButtonText("Replace").setWarning().onClick(async () => {
        this.close();
        for (const { file, text } of this.different) await this.app.vault.modify(file, text);
        new import_obsidian3.Notice(`Replaced ${this.different.length} infobox design${this.different.length === 1 ? "" : "s"}.`);
      })
    );
  }
  onClose() {
    this.contentEl.empty();
  }
};

// src/main.ts
var DEFAULT_FOLDER = "Infobox designs";
var InfoboxPlugin = class extends import_obsidian4.Plugin {
  constructor() {
    super(...arguments);
    this.designFolder = DEFAULT_FOLDER;
    this.designs = [];
    this.designErrors = [];
    this.boxes = /* @__PURE__ */ new Set();
    /** Which sections were opened or closed by hand. Forgotten when Obsidian closes. */
    this.openSections = /* @__PURE__ */ new Map();
  }
  async onload() {
    const saved = await this.loadData();
    this.designFolder = saved?.designFolder || DEFAULT_FOLDER;
    this.addSettingTab(new InfoboxSettings(this.app, this));
    this.registerMarkdownCodeBlockProcessor("infobox", (code, el, ctx) => {
      ctx.addChild(new Infobox(el, this, ctx.sourcePath, code));
    });
    this.app.workspace.onLayoutReady(() => {
      void this.reloadDesigns();
      const reload = (0, import_obsidian4.debounce)(() => void this.reloadDesigns(), 300, true);
      const check = (path) => {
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
        })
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
  async setDesignFolder(value) {
    const path = value.trim() ? (0, import_obsidian4.normalizePath)(value.trim()) : "";
    this.designFolder = path && path !== "/" ? path : DEFAULT_FOLDER;
    await this.saveData({ designFolder: this.designFolder });
    await this.reloadDesigns();
  }
};
var InfoboxSettings = class extends import_obsidian4.PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }
  display() {
    const { containerEl, plugin } = this;
    containerEl.empty();
    new import_obsidian4.Setting(containerEl).setName("Design folder").setDesc("The folder in your vault that holds the infobox designs, one note each.").addText((text) => {
      text.setPlaceholder(DEFAULT_FOLDER).setValue(plugin.designFolder);
      text.onChange((value) => void plugin.setDesignFolder(value));
      new FolderSuggest(this.app, text.inputEl, (path) => {
        text.setValue(path);
        void plugin.setDesignFolder(path);
      });
    });
    new import_obsidian4.Setting(containerEl).setName("Import designs").setDesc("Download the design notes from the plugin's GitHub repo into the design folder. It asks before replacing any of yours.").addButton(
      (button) => button.setButtonText("Import").onClick(async () => {
        button.setDisabled(true);
        await importDesigns(this.app, plugin.designFolder);
        await plugin.reloadDesigns();
        this.display();
      })
    );
    const status = containerEl.createDiv({ cls: "setting-item-description" });
    status.createEl("p", {
      text: plugin.designs.length ? `Designs in use: ${plugin.designs.map((design) => design.name).join(", ")}.` : "No designs in this folder yet."
    });
    if (plugin.designErrors.length) {
      status.createEl("p", { text: "These notes couldn't be read as designs:" });
      const list2 = status.createEl("ul");
      for (const error of plugin.designErrors) list2.createEl("li", { text: error });
    }
  }
};
var FolderSuggest = class extends import_obsidian4.AbstractInputSuggest {
  constructor(app, input, choose) {
    super(app, input);
    this.choose = choose;
  }
  getSuggestions(query) {
    const wanted = query.toLowerCase();
    return this.app.vault.getAllFolders().filter((folder) => folder.path.toLowerCase().includes(wanted));
  }
  renderSuggestion(folder, el) {
    el.setText(folder.path);
  }
  selectSuggestion(folder) {
    this.choose(folder.path);
    this.close();
  }
};
