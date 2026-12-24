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
var import_obsidian5 = require("obsidian");

// src/box.ts
var import_obsidian2 = require("obsidian");

// src/formula.ts
var TOKEN = /\s*(?:(\d+(?:\.\d+)?)|"([^"]*)"|'([^']*)'|\[([^\]]+)\]|([\p{L}_][\p{L}\p{N}_]*)|(<=|>=|!=|==|[-+*/()<>=,]))/uy;
function tokenise(source) {
  const tokens = [];
  const text = source.trimEnd();
  TOKEN.lastIndex = 0;
  while (TOKEN.lastIndex < text.length) {
    const start = TOKEN.lastIndex;
    const match = TOKEN.exec(text);
    if (!match) throw new Error(`Can't read "${text.slice(start).trim()}"`);
    const [, number, double, single, property, name, symbol] = match;
    if (number !== void 0) tokens.push({ kind: "number", text: number });
    else if (double !== void 0 || single !== void 0) tokens.push({ kind: "text", text: double ?? single });
    else if (property !== void 0) tokens.push({ kind: "property", text: property.trim() });
    else if (name !== void 0) tokens.push({ kind: "name", text: name });
    else tokens.push({ kind: "symbol", text: symbol });
  }
  tokens.push({ kind: "end", text: "the end" });
  return tokens;
}
function clean(value) {
  if (value == null || value === "") return null;
  if (Array.isArray(value)) {
    const filled = value.filter((item) => item != null && item !== "");
    return filled.length ? filled : null;
  }
  if (typeof value === "number" || typeof value === "string" || typeof value === "boolean") return value;
  throw new Error("That property holds a group of values");
}
var holds = (value) => value !== null && value !== false && value !== "";
var asText = (value) => Array.isArray(value) ? value.join(", ") : String(value);
function asNumber(value) {
  if (typeof value === "number") return value;
  return typeof value === "string" && value.trim() !== "" && Number.isFinite(Number(value)) ? Number(value) : null;
}
function needNumber(value) {
  const number = asNumber(value);
  if (number === null) throw new Error(`"${asText(value)}" isn't a number`);
  return number;
}
var tidy = (number) => Number(number.toFixed(10));
function calculate(symbol, a, b) {
  if (a === null || b === null) return null;
  if (symbol === "+") {
    const [x2, y2] = [asNumber(a), asNumber(b)];
    return x2 !== null && y2 !== null ? tidy(x2 + y2) : asText(a) + asText(b);
  }
  const [x, y] = [needNumber(a), needNumber(b)];
  if (symbol === "-") return tidy(x - y);
  if (symbol === "*") return tidy(x * y);
  if (y === 0) throw new Error("Can't divide by 0");
  return tidy(x / y);
}
function compare(symbol, a, b) {
  const numbers = a !== null && b !== null && asNumber(a) !== null && asNumber(b) !== null;
  const x = numbers ? needNumber(a) : a === null ? null : asText(a);
  const y = numbers ? needNumber(b) : b === null ? null : asText(b);
  if (symbol === "=" || symbol === "==") return x === y;
  if (symbol === "!=") return x !== y;
  if (x === null || y === null) return null;
  if (symbol === "<") return x < y;
  if (symbol === "<=") return x <= y;
  if (symbol === ">") return x > y;
  return x >= y;
}
var FUNCTIONS = {
  if: {
    min: 2,
    max: 3,
    build: ([test, yes, no]) => (lookup) => holds(test(lookup)) ? yes(lookup) : no ? no(lookup) : null
  },
  round: {
    min: 1,
    max: 2,
    build: ([value, places]) => (lookup) => {
      const number = value(lookup);
      const digits = places ? places(lookup) : 0;
      if (number === null || digits === null) return null;
      const scale = 10 ** needNumber(digits);
      return tidy(Math.round(tidy(needNumber(number) * scale)) / scale);
    }
  }
};
function parseFormula(source) {
  const tokens = tokenise(source);
  let at = 0;
  const takeSymbol = (...symbols) => {
    const token = tokens[at];
    if (token.kind !== "symbol" || !symbols.includes(token.text)) return null;
    at++;
    return token.text;
  };
  const needSymbol = (symbol) => {
    if (!takeSymbol(symbol)) throw new Error(`Expected "${symbol}" but found ${describe(tokens[at])}`);
  };
  const describe = (token) => token.kind === "end" ? "the end" : `"${token.text}"`;
  const chain = (next, symbols, apply) => () => {
    let left = next();
    for (let symbol = takeSymbol(...symbols); symbol; symbol = takeSymbol(...symbols)) {
      const [a, b, op] = [left, next(), symbol];
      left = (lookup) => apply(op, a(lookup), b(lookup));
    }
    return left;
  };
  const single = () => {
    if (takeSymbol("-")) {
      const value = single();
      return (lookup) => calculate("-", 0, value(lookup));
    }
    if (takeSymbol("(")) {
      const inside = either();
      needSymbol(")");
      return inside;
    }
    const token = tokens[at++];
    if (token.kind === "number") return () => Number(token.text);
    if (token.kind === "text") return () => token.text;
    if (token.kind === "property") return (lookup) => clean(lookup(token.text, true));
    if (token.kind === "name" && token.text.toLowerCase() !== "or") {
      const name = token.text;
      if (takeSymbol("(")) return call(name);
      if (name === "true" || name === "false") return () => name === "true";
      return (lookup) => clean(lookup(name, false));
    }
    throw new Error(`Didn't expect ${describe(token)}`);
  };
  const call = (name) => {
    const known = Object.prototype.hasOwnProperty.call(FUNCTIONS, name.toLowerCase());
    if (!known) throw new Error(`There's no function called "${name}"`);
    const { min, max, build } = FUNCTIONS[name.toLowerCase()];
    const args = [either()];
    while (takeSymbol(",")) args.push(either());
    needSymbol(")");
    if (args.length < min || args.length > max) throw new Error(`${name}() needs ${min} or ${max} values`);
    return build(args);
  };
  const times = chain(single, ["*", "/"], calculate);
  const plus = chain(times, ["+", "-"], calculate);
  const comparison = chain(plus, ["=", "==", "!=", "<", "<=", ">", ">="], compare);
  const either = () => {
    const options = [comparison()];
    while (tokens[at].kind === "name" && tokens[at].text.toLowerCase() === "or") {
      at++;
      options.push(comparison());
    }
    if (options.length === 1) return options[0];
    return (lookup) => {
      let value = null;
      for (const option of options) {
        value = option(lookup);
        if (holds(value)) break;
      }
      return value;
    };
  };
  const formula = either();
  if (tokens[at].kind !== "end") throw new Error(`Didn't expect ${describe(tokens[at])}`);
  return formula;
}
function findProperty(properties, name) {
  const own = (object, key) => Object.prototype.hasOwnProperty.call(object, key) ? key : Object.keys(object).find((other) => other.toLowerCase() === key.toLowerCase());
  const whole = own(properties, name);
  if (whole !== void 0) return properties[whole];
  let value = properties;
  for (const part of name.split(".")) {
    if (!value || typeof value !== "object" || Array.isArray(value)) return null;
    const key = own(value, part);
    if (key === void 0) return null;
    value = value[key];
  }
  return value;
}
function campaignYear(tags, hub) {
  const years = tags.map((tag) => findProperty(hub, `year-${tag}`)).filter((year) => year != null && year !== "");
  return new Set(years.map(String)).size === 1 ? years[0] : null;
}

// src/statblock.ts
var import_obsidian = require("obsidian");
var BLOCK = /^[ \t]*(`{3,}|~{3,})[ \t]*statblock[ \t]*\r?\n([\s\S]*?)^[ \t]*\1[ \t]*\r?$/m;
function findStatblock(text) {
  const block = text.match(BLOCK);
  if (!block) return null;
  try {
    const values = (0, import_obsidian.parseYaml)(block[2]);
    if (values == null) return null;
    if (typeof values === "object" && !Array.isArray(values)) return values;
  } catch {
  }
  return new Error("Can't read the statblock");
}

// src/box.ts
var isEmpty = (value) => value == null || value === "" || Array.isArray(value) && value.every(isEmpty);
function parseLink(value) {
  const match = typeof value === "string" && value.trim().match(/^!?\[\[([^\]|]+)(?:\|([^\]]*))?\]\]$/);
  return match ? { path: match[1].trim(), text: (match[2] ?? "").trim() } : null;
}
var Infobox = class extends import_obsidian2.MarkdownRenderChild {
  constructor(container, plugin, sourcePath, code) {
    super(container);
    this.plugin = plugin;
    this.sourcePath = sourcePath;
    this.code = code;
    this.drawn = "";
    /** Which image is showing. Kept while the box redraws, but not saved. */
    this.tab = 0;
    /** Other notes whose properties this box shows. */
    this.readsFrom = /* @__PURE__ */ new Set();
  }
  onload() {
    this.plugin.boxes.add(this);
    this.registerEvent(
      this.plugin.app.metadataCache.on("changed", (file, text) => {
        const isOwn = file.path === this.sourcePath;
        if (isOwn && this.statblock !== void 0) this.statblock = findStatblock(text);
        if (isOwn || this.readsFrom.has(file.path)) this.draw();
      })
    );
    this.draw();
  }
  onunload() {
    this.plugin.boxes.delete(this);
  }
  async loadStatblock() {
    const file = this.plugin.app.vault.getAbstractFileByPath(this.sourcePath);
    const text = file instanceof import_obsidian2.TFile ? await this.plugin.app.vault.cachedRead(file) : "";
    if (this.statblock === void 0) this.statblock = findStatblock(text);
    if (this.plugin.boxes.has(this)) this.draw(true);
  }
  properties(path) {
    return this.plugin.app.metadataCache.getCache(path)?.frontmatter ?? {};
  }
  findDesign(properties, wanted) {
    const { designs } = this.plugin;
    if (wanted) {
      const name = String(wanted).toLowerCase();
      return designs.find((d) => d.name.toLowerCase() === name) ?? `There's no infobox design called "${wanted}".`;
    }
    if (!designs.length) return "No infobox designs found. Import them in the Campaign Infobox settings.";
    const tags = ((0, import_obsidian2.parseFrontMatterTags)(properties) ?? []).map((tag) => tag.slice(1).toLowerCase());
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
    if (source.statblock) {
      if (this.statblock instanceof Error) throw this.statblock;
      const value = this.join(this.statblock ?? {}, source.statblock);
      if (!isEmpty(value)) return value;
    }
    if (source.or) return this.join(own, source.or);
    return null;
  }
  /** Several fields share one row, such as CR and role. */
  join(values, fields) {
    const filled = [fields].flat().map((field) => values[field]).filter((value) => !isEmpty(value));
    return filled.length > 1 ? filled.map((value) => [value].flat().join(", ")).join(" ") : filled[0];
  }
  calculate(row, own) {
    try {
      if (!row.formula) return { value: this.read(row.source, own) };
      if (row.formula instanceof Error) throw row.formula;
      return {
        value: row.formula(
          (name, bracketed) => name.toLowerCase() === "year" && !bracketed ? this.year(own) : findProperty(own, name)
        )
      };
    } catch (error) {
      return { error: error.message };
    }
  }
  year(own) {
    const hub = this.plugin.app.metadataCache.getFirstLinkpathDest(this.plugin.settings.yearNote, "");
    if (!hub) return null;
    this.readsFrom.add(hub.path);
    const tags = ((0, import_obsidian2.parseFrontMatterTags)(own) ?? []).map((tag) => tag.slice(1));
    return campaignYear(tags, this.properties(hub.path));
  }
  /** Skips the work when nothing the box shows has changed, unless `force` is set. */
  draw(force = false) {
    const own = this.properties(this.sourcePath);
    let options = {};
    let design;
    try {
      options = (0, import_obsidian2.parseYaml)(this.code) ?? {};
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
    if (this.statblock === void 0 && rows.some((row) => row.source.statblock)) {
      void this.loadStatblock();
      return;
    }
    const images = this.pickImages(design, own, options.tabs);
    const sections = design.sections.map((section) => ({
      section,
      rows: section.rows.map((row) => ({ label: row.label, ...this.calculate(row, own) })).filter((row) => row.error || !isEmpty(row.value))
    })).filter(({ rows: rows2 }) => rows2.length > 0);
    const drawn = JSON.stringify([design.name, images, sections]);
    if (!force && drawn === this.drawn) return;
    this.drawn = drawn;
    this.containerEl.empty();
    const box = this.containerEl.createDiv({ cls: "cinfobox" });
    this.drawImages(box, images);
    for (const { section, rows: rows2 } of sections) {
      const table = this.drawSection(box, section);
      for (const row of rows2) {
        const line = table.createDiv({ cls: "cinfobox-row" });
        line.createEl("strong", { cls: "cinfobox-label", text: row.label });
        const cell = line.createDiv({ cls: "cinfobox-value" });
        if (row.error) cell.createSpan({ cls: "cinfobox-error", text: row.error });
        else for (const value of [row.value].flat()) if (!isEmpty(value)) this.drawValue(cell.createDiv(), value);
      }
    }
  }
  /** Every real image, or else the first placeholder on its own. */
  pickImages(design, own, names) {
    const pictures = design.images.map(({ field, tab }) => ({ field, tab: tab || "Standard" }));
    const extras = Object.keys(own).filter((field) => /^art\d+$/.test(field) && !pictures.some((picture) => picture.field === field)).map((field) => Number(field.slice(3))).sort((a, b) => a - b);
    if (design.images.length) {
      for (const number of extras) {
        pictures.push({ field: `art${number}`, tab: number > 1 ? `Alternative ${number}` : "Alternative" });
      }
    }
    const isPlaceholder = (value) => /^placeholder/i.test((parseLink(value)?.path ?? value).split("/").pop() ?? "");
    const filled = pictures.map(({ field, tab }) => ({ tab, value: own[field] })).filter((picture) => typeof picture.value === "string" && picture.value.trim() !== "");
    const real = filled.filter(({ value }) => !isPlaceholder(value));
    const shown = real.length ? real : filled.slice(0, 1);
    const custom = Array.isArray(names) ? names : [];
    return shown.map(({ tab, value }, i) => ({ tab: isEmpty(custom[i]) ? tab : String(custom[i]), value }));
  }
  drawImages(box, images) {
    if (images.length < 2) {
      if (images.length) this.drawImage(box, images[0].value);
      return;
    }
    const bar = box.createDiv({ cls: "cinfobox-tabs", attr: { role: "tablist", "data-ignore-swipe": "true" } });
    const tabs = images.map(({ tab }) => bar.createDiv({ cls: "cinfobox-tab", text: tab, attr: { role: "tab" } }));
    const panels = images.map(({ value }) => this.drawImage(box, value));
    const show = (chosen) => {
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
  drawImage(box, value) {
    const { app } = this.plugin;
    const link = parseLink(value);
    const path = link?.path ?? value;
    const file = app.metadataCache.getFirstLinkpathDest(path, this.sourcePath);
    const src = file instanceof import_obsidian2.TFile ? app.vault.getResourcePath(file) : /^https?:\/\//.test(path) ? path : null;
    const figure = box.createEl("figure", { cls: "cinfobox-image" });
    if (src) figure.createEl("img", { attr: { src, alt: link?.text ?? "" } });
    else figure.createDiv({ cls: "cinfobox-error", text: `Image not found: ${path}` });
    if (link?.text) figure.createEl("figcaption", { text: link.text });
    return figure;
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
      void app.workspace.openLinkText(path, this.sourcePath, import_obsidian2.Keymap.isModEvent(event));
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
var import_obsidian3 = require("obsidian");
function prepareFormula(source) {
  try {
    return parseFormula(String(source));
  } catch (error) {
    return error;
  }
}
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
  const raw = (0, import_obsidian3.parseYaml)(block[1]);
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
            const { formula } = source;
            return {
              label,
              source,
              formula: formula == null ? void 0 : prepareFormula(formula)
            };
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
  const folder = app.vault.getAbstractFileByPath((0, import_obsidian3.normalizePath)(folderPath));
  if (folder instanceof import_obsidian3.TFolder) {
    for (const file of folder.children) {
      if (!(file instanceof import_obsidian3.TFile) || file.extension !== "md") continue;
      try {
        const design = parseDesign(file.basename, await app.vault.cachedRead(file));
        designs.push(design);
        for (const { label, formula } of design.sections.flatMap((section) => section.rows)) {
          if (formula instanceof Error) errors.push(`${file.basename}, ${label}: ${formula.message}`);
        }
      } catch (error) {
        errors.push(`${file.basename}: ${error.message}`);
      }
    }
  }
  designs.sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
  return { designs, errors };
}

// src/import.ts
var import_obsidian4 = require("obsidian");
var REPO = "Gizmo73/obsidian-infobox";
async function downloadDesigns() {
  const api = `https://api.github.com/repos/${REPO}`;
  const commit = (await (0, import_obsidian4.requestUrl)(`${api}/commits/main`)).json.sha;
  const files = (await (0, import_obsidian4.requestUrl)(`${api}/contents/designs?ref=${commit}`)).json;
  return Promise.all(
    files.filter((file) => file.type === "file" && /^[^\\/]+\.md$/.test(file.name)).map(async (file) => ({ name: file.name, text: (await (0, import_obsidian4.requestUrl)(file.download_url)).text }))
  );
}
async function importDesigns(app, folder) {
  try {
    const downloaded = await downloadDesigns();
    if (!app.vault.getAbstractFileByPath(folder)) await app.vault.createFolder(folder);
    let added = 0;
    const different = [];
    for (const { name, text } of downloaded) {
      const path = (0, import_obsidian4.normalizePath)(`${folder}/${name}`);
      const file = app.vault.getAbstractFileByPath(path);
      if (!file) {
        await app.vault.create(path, text);
        added++;
      } else if (file instanceof import_obsidian4.TFile && await app.vault.read(file) !== text) {
        different.push({ file, text });
      }
    }
    new import_obsidian4.Notice(
      added ? `Added ${added} infobox design${added === 1 ? "" : "s"} to ${folder}.` : "No new infobox designs to add."
    );
    if (different.length) new ReplaceModal(app, different).open();
  } catch (error) {
    console.error("Campaign Infobox: import failed", error);
    new import_obsidian4.Notice(`Couldn't import the infobox designs: ${error.message}`);
  }
}
var ReplaceModal = class extends import_obsidian4.Modal {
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
    new import_obsidian4.Setting(this.contentEl).addButton((button) => button.setButtonText("Keep mine").setCta().onClick(() => this.close())).addButton(
      (button) => button.setButtonText("Replace").setWarning().onClick(async () => {
        this.close();
        for (const { file, text } of this.different) await this.app.vault.modify(file, text);
        new import_obsidian4.Notice(`Replaced ${this.different.length} infobox design${this.different.length === 1 ? "" : "s"}.`);
      })
    );
  }
  onClose() {
    this.contentEl.empty();
  }
};

// src/main.ts
var DEFAULTS = { designFolder: "Infobox designs", yearNote: "Vault Hub" };
var InfoboxPlugin = class extends import_obsidian5.Plugin {
  constructor() {
    super(...arguments);
    this.settings = { ...DEFAULTS };
    this.designs = [];
    this.designErrors = [];
    this.boxes = /* @__PURE__ */ new Set();
    /** Which sections were opened or closed by hand. Forgotten when Obsidian closes. */
    this.openSections = /* @__PURE__ */ new Map();
  }
  async onload() {
    this.settings = { ...DEFAULTS, ...await this.loadData() };
    this.addSettingTab(new InfoboxSettings(this.app, this));
    this.registerMarkdownCodeBlockProcessor("infobox", (code, el, ctx) => {
      ctx.addChild(new Infobox(el, this, ctx.sourcePath, code));
    });
    this.app.workspace.onLayoutReady(() => {
      void this.reloadDesigns();
      const reload = (0, import_obsidian5.debounce)(() => void this.reloadDesigns(), 300, true);
      const check = (path) => {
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
        })
      );
    });
  }
  async reloadDesigns() {
    const { designs, errors } = await loadDesigns(this.app, this.settings.designFolder);
    this.designs = designs;
    this.designErrors = errors;
    for (const error of errors) console.warn(`Campaign Infobox: ${error}`);
    for (const box of this.boxes) box.draw(true);
  }
  async setDesignFolder(value) {
    const path = value.trim() ? (0, import_obsidian5.normalizePath)(value.trim()) : "";
    this.settings.designFolder = path && path !== "/" ? path : DEFAULTS.designFolder;
    await this.saveData(this.settings);
    await this.reloadDesigns();
  }
  async setYearNote(value) {
    this.settings.yearNote = value.trim().replace(/\.md$/, "") || DEFAULTS.yearNote;
    await this.saveData(this.settings);
    for (const box of this.boxes) box.draw();
  }
};
var InfoboxSettings = class extends import_obsidian5.PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }
  display() {
    const { containerEl, plugin } = this;
    containerEl.empty();
    new import_obsidian5.Setting(containerEl).setName("Design folder").setDesc("The folder in your vault that holds the infobox designs, one note each.").addText((text) => {
      text.setPlaceholder(DEFAULTS.designFolder).setValue(plugin.settings.designFolder);
      text.onChange((value) => void plugin.setDesignFolder(value));
      new FolderSuggest(this.app, text.inputEl, (path) => {
        text.setValue(path);
        void plugin.setDesignFolder(path);
      });
    });
    new import_obsidian5.Setting(containerEl).setName("Import designs").setDesc("Download the design notes from the plugin's GitHub repo into the design folder. It asks before replacing any of yours.").addButton(
      (button) => button.setButtonText("Import").onClick(async () => {
        button.setDisabled(true);
        await importDesigns(this.app, plugin.settings.designFolder);
        await plugin.reloadDesigns();
        this.display();
      })
    );
    new import_obsidian5.Setting(containerEl).setName("Campaign years note").setDesc("The note with the current year of each campaign, in properties such as year-LiS. The ending matches the campaign's tag.").addText(
      (text) => text.setPlaceholder(DEFAULTS.yearNote).setValue(plugin.settings.yearNote).onChange((value) => void plugin.setYearNote(value))
    );
    const status = containerEl.createDiv({ cls: "setting-item-description" });
    status.createEl("p", {
      text: plugin.designs.length ? `Designs in use: ${plugin.designs.map((design) => design.name).join(", ")}.` : "No designs in this folder yet."
    });
    if (plugin.designErrors.length) {
      status.createEl("p", { text: "Problems in your designs:" });
      const list2 = status.createEl("ul");
      for (const error of plugin.designErrors) list2.createEl("li", { text: error });
    }
  }
};
var FolderSuggest = class extends import_obsidian5.AbstractInputSuggest {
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
