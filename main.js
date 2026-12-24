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
var import_obsidian8 = require("obsidian");

// src/box.ts
var import_obsidian3 = require("obsidian");

// src/designs.ts
var import_obsidian = require("obsidian");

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

// src/designs.ts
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
  const raw = (0, import_obsidian.parseYaml)(block[1]);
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
function matchDesign(designs, properties) {
  const tags = ((0, import_obsidian.parseFrontMatterTags)(properties) ?? []).map((tag) => tag.slice(1).toLowerCase());
  return designs.find((design) => tags.includes(design.tag.toLowerCase()));
}
async function loadDesigns(app, folderPath) {
  const designs = [];
  const errors = [];
  const folder = app.vault.getAbstractFileByPath((0, import_obsidian.normalizePath)(folderPath));
  if (folder instanceof import_obsidian.TFolder) {
    for (const file of folder.children) {
      if (!(file instanceof import_obsidian.TFile) || file.extension !== "md") continue;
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

// src/values.ts
var isEmpty = (value) => value == null || value === "" || Array.isArray(value) && value.every(isEmpty);
function parseLink(value) {
  const match = typeof value === "string" && value.trim().match(/^!?\[\[([^\]|]+)(?:\|([^\]]*))?\]\]$/);
  return match ? { path: match[1].trim(), text: (match[2] ?? "").trim() } : null;
}
var isPlaceholder = (value) => /^placeholder/i.test((parseLink(value)?.path ?? value).split("/").pop() ?? "");
var alternativeName = (number) => number > 1 ? `Alternative ${number}` : "Alternative";

// src/lineage.ts
function findLineage(app) {
  const { plugins } = app;
  return plugins?.plugins?.["lineage-family-tree"]?.index ?? null;
}
function listMarriages(index, path, own) {
  const marriages = [];
  if (index) {
    index.ensureBuilt();
    const { store } = index;
    for (const spouse of store.spouses(path)) {
      const { name, path: note } = store.info(spouse);
      const year = store.marriedYear(path, spouse) ?? store.marriedYear(spouse, path);
      marriages.push({ year, name, link: note ? `[[${note.replace(/\.md$/, "")}|${name}]]` : `[[${name}]]` });
    }
  } else {
    const years = [findProperty(own, "married")].flat();
    for (const [i, spouse] of [findProperty(own, "spouse")].flat().entries()) {
      if (isEmpty(spouse)) continue;
      const year = isEmpty(years[i]) ? NaN : Number(years[i]);
      marriages.push({ year: Number.isInteger(year) ? year : null, name: String(spouse), link: String(spouse) });
    }
  }
  return marriages.sort((a, b) => (a.year ?? Infinity) - (b.year ?? Infinity) || a.name.localeCompare(b.name)).map(({ year, link }) => `${year ?? "?"} to ${link}`);
}

// src/statblock.ts
var import_obsidian2 = require("obsidian");
var BLOCK = /^[ \t]*(`{3,}|~{3,})[ \t]*statblock[ \t]*\r?\n([\s\S]*?)^[ \t]*\1[ \t]*\r?$/m;
function findStatblock(text) {
  const block = text.match(BLOCK);
  if (!block) return null;
  try {
    const values = (0, import_obsidian2.parseYaml)(block[2]);
    if (values == null) return null;
    if (typeof values === "object" && !Array.isArray(values)) return values;
  } catch {
  }
  return new Error("Can't read the statblock");
}

// src/box.ts
var Infobox = class extends import_obsidian3.MarkdownRenderChild {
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
    /** Set once the box shows marriages, which can change when someone else's note does. */
    this.lineage = null;
    this.stopLineage = () => {
    };
    this.drawSoon = (0, import_obsidian3.debounce)(() => this.draw(), 300, true);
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
    this.stopLineage();
    this.drawSoon.cancel();
  }
  marriages(own) {
    const lineage = findLineage(this.plugin.app);
    if (lineage !== this.lineage) {
      this.stopLineage();
      this.lineage = lineage;
      this.stopLineage = lineage?.subscribe(() => this.drawSoon()) ?? (() => {
      });
    }
    return listMarriages(lineage, this.sourcePath, own);
  }
  async loadStatblock() {
    const file = this.plugin.app.vault.getAbstractFileByPath(this.sourcePath);
    const text = file instanceof import_obsidian3.TFile ? await this.plugin.app.vault.cachedRead(file) : "";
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
    return matchDesign(designs, properties) ?? "No infobox design matches this note's tags.";
  }
  read(source, own) {
    if (source.note) {
      const file = this.plugin.app.metadataCache.getFirstLinkpathDest(source.note, this.sourcePath);
      if (!file) return null;
      this.readsFrom.add(file.path);
      return this.properties(file.path)[source.field ?? ""];
    }
    if (source.lineage) {
      if (source.lineage !== "marriages") throw new Error(`"lineage" can only be "marriages"`);
      return this.marriages(own);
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
    const tags = ((0, import_obsidian3.parseFrontMatterTags)(own) ?? []).map((tag) => tag.slice(1));
    return campaignYear(tags, this.properties(hub.path));
  }
  /** Skips the work when nothing the box shows has changed, unless `force` is set. */
  draw(force = false) {
    const own = this.properties(this.sourcePath);
    let options = {};
    let design;
    try {
      options = (0, import_obsidian3.parseYaml)(this.code) ?? {};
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
        pictures.push({ field: `art${number}`, tab: alternativeName(number) });
      }
    }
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
    const src = file instanceof import_obsidian3.TFile ? app.vault.getResourcePath(file) : /^https?:\/\//.test(path) ? path : null;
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
      void app.workspace.openLinkText(path, this.sourcePath, import_obsidian3.Keymap.isModEvent(event));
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

// src/converter.ts
var import_obsidian4 = require("obsidian");

// src/convert.ts
var COPIES = {
  aliases_display: "aliases",
  titles_display: "titles",
  org_display: "organisations",
  religion_display: "religions"
};
var OLD_BOX = /^>[ \t]*\[!infobox[^\n]*(?:\n>[^\n]*)*/gm;
var TITLE = /^>\s*\[!infobox([^\]]*)\][+-]?\s*(?:<font[^>]*>)?\s*(?:Infobox)?\s*(?:<\/font>)?$/;
var LAYOUT = /* @__PURE__ */ new Set(["", "no-blending", "black", "ws-med"]);
var COPY_BLOCK = /^```meta-bind-js-view[ \t]*\r?\n([\s\S]*?)^```[ \t]*\r?$/gm;
var COPY_CODE = /^\{(\w+)\} as (\w+) save to \{(\w+)\} hidden --- const (\w+) = context\.bound\.\2; if \(!Array\.isArray\(\4\) \|\| \4\.length === 0\) return ""; return \4\.join\("<br>"\);$/;
function findFrontmatter(text) {
  const match = text.match(/^(---[ \t]*\r?\n)([\s\S]*?)^---[ \t]*\r?$/m);
  return match?.index === 0 ? { start: match[1].length, end: match[1].length + match[2].length } : null;
}
function applyEdits(text, edits) {
  let result = "";
  let at = 0;
  for (const { start, end, insert } of edits) {
    result += text.slice(at, start) + insert;
    at = end;
  }
  return result + text.slice(at);
}
function invertEdits(text, edits) {
  let shift = 0;
  return edits.map(({ start, end, insert }) => {
    const back = { start: start + shift, end: start + shift + insert.length, insert: text.slice(start, end) };
    shift += insert.length - (end - start);
    return back;
  });
}
function readBox(box) {
  const [title, ...lines] = box.split("\n").map((line) => line.trim());
  const layout = title.match(TITLE);
  if (!layout) return { problem: `The box's first line is unusual: ${title}` };
  const extra = layout[1].split("|").flatMap((part) => part.trim().split(/\s+/)).find((word) => !LAYOUT.has(word));
  if (extra) return { problem: `The box uses the layout option "${extra}"` };
  const fields = [];
  const images = [];
  const tabs = [];
  let marriages = false;
  for (const line of lines) {
    const text = line.replace(/^(?:>\s*)+/, "");
    const image = text.match(/^`VIEW\[!\{([^{}]+)\}\]\[text\(renderMarkdown\)\]`$/);
    const option = text.match(/^option\(\d+,\s*([^)]*)\),?$/);
    const row = text.match(/^\|\s*\*\*[^*|]+\*\*\s*\|\s*`VIEW\[([^`]*)\]`\s*\|{1,2}$/);
    if (/^\|\s*\*\*[^*|]+\*\*\s*\|\s*`lineage-married`\s*\|{1,2}$/.test(text)) marriages = true;
    else if (image) images.push(image[1]);
    else if (option) tabs.push(option[1].trim());
    else if (row) {
      for (const [, name] of row[1].matchAll(/\{([^{}]+)\}/g)) fields.push(name.replace(/^\["(.*)"\]$/, "$1"));
    } else if (!/^(?:|#{1,6} .*|[|\s:-]+|```(?:meta-bind)?|INPUT\[select\(|class\(tabbed\)|\)\]|\[!tabbed-box\])$/.test(text)) {
      return { problem: `The box has a line of its own: ${text}` };
    }
  }
  return { fields, images, tabs, marriages };
}
function findLoss(fields, design, properties) {
  const sources = design.sections.flatMap((section) => section.rows).map((row) => row.source);
  const formulas = sources.map((source) => String(source.formula ?? ""));
  const shown = new Set(sources.flatMap((source) => [source.note ? [] : source.field ?? [], source.or ?? []]).flat(2));
  const inFormula = (name) => formulas.some((formula) => new RegExp(`(?<![\\w.-])${name.replace(/[^\w]/g, "\\$&")}(?![\\w.-])`).test(formula));
  for (const field of fields) {
    const [note, other] = field.split("#");
    if (other !== void 0) {
      const same = sources.some((source) => source.note === note && source.field === other);
      if (!same && !(other === "currentYear" && inFormula("year"))) {
        return `The old box shows ${other} from ${note}, but the ${design.name} design doesn't`;
      }
      continue;
    }
    const name = COPIES[field] ?? field;
    if (shown.has(name) || inFormula(name) || isEmpty(findProperty(properties, name))) continue;
    return `The old box shows ${name}, but the ${design.name} design doesn't`;
  }
  return null;
}
function convertTabs(images, tabs, design, properties) {
  const names = new Map(design.images.map(({ field, tab }) => [field, tab || "Standard"]));
  for (const image of images) {
    const alternative = image.match(/^art(\d+)$/);
    if (!names.has(image) && alternative) names.set(image, alternativeName(Number(alternative[1])));
    if (!names.has(image)) return { problem: `The old box shows the image ${image}, but the ${design.name} design doesn't` };
  }
  if (!tabs.length && images.length < 2) return { line: "" };
  if (tabs.length !== images.length) return { problem: "The box has a different number of tabs and images" };
  if (tabs.every((tab, i) => tab === names.get(images[i]))) return { line: "" };
  const order = [...names.keys()];
  const real = images.every((image) => {
    const value = properties[image];
    return typeof value === "string" && value !== "" && !isPlaceholder(value);
  });
  if (!real || order.join() !== images.join()) return { problem: `The tabs have names of their own: ${tabs.join(", ")}` };
  return { line: `tabs: [${tabs.map((tab) => JSON.stringify(tab)).join(", ")}]` };
}
function convertNote(text, properties, design) {
  const boxes = [...text.matchAll(OLD_BOX)];
  if (boxes.length !== 1) return { problem: boxes.length ? "The note has more than one old box" : "The note has no old box" };
  if (/^```infobox\b/m.test(text)) return { problem: "The note already has a new infobox" };
  const box = boxes[0];
  const old = readBox(box[0]);
  if ("problem" in old) return old;
  if (old.marriages && !design.sections.some(({ rows }) => rows.some(({ source }) => source.lineage))) {
    return { problem: `The old box shows marriages, but the ${design.name} design doesn't` };
  }
  const loss = findLoss(old.fields, design, properties);
  if (loss) return { problem: loss };
  const tabs = convertTabs(old.images, old.tabs, design, properties);
  if ("problem" in tabs) return tabs;
  const eol = text.includes("\r\n") ? "\r\n" : "\n";
  const boxEnd = box.index + box[0].replace(/\r$/, "").length;
  const insert = ["```infobox", ...tabs.line ? [tabs.line] : [], "```"].join(eol);
  const edits = [{ start: box.index, end: boxEnd, insert }];
  for (const [copy, original] of Object.entries(COPIES)) {
    if (!isEmpty(properties[copy]) && isEmpty(properties[original])) {
      return { problem: `${copy} has a value, but ${original} is empty` };
    }
  }
  const frontEnd = findFrontmatter(text)?.end ?? 0;
  for (const copy of Object.keys(COPIES)) {
    const line = new RegExp(`^${copy}:[^\\n]*\\n(?:(?:[ \\t]+[^\\n]*|- [^\\n]*)\\n)*`, "m").exec(text.slice(0, frontEnd));
    if (line) edits.push({ start: line.index, end: line.index + line[0].length, insert: "" });
  }
  let tail = text.length;
  for (const block of [...text.matchAll(COPY_BLOCK)].reverse()) {
    const code = block[1].replace(/\s+/g, " ").trim().match(COPY_CODE);
    if (!code || COPIES[code[3]] !== code[1]) continue;
    let start = block.index;
    let end = start + block[0].length;
    end += (text.slice(end, tail).match(/^\s*(?:\n|$)/) ?? [""])[0].length;
    if (end >= tail) {
      const above = text.slice(0, start).trimEnd().length;
      const ending = text.slice(above, start).match(/^[ \t]*\r?\n/);
      start = above + (ending ? ending[0].length : 0);
      tail = start;
    }
    edits.push({ start, end, insert: "" });
  }
  edits.sort((a, b) => a.start - b.start);
  const left = applyEdits(text, edits);
  const stillUsed = Object.keys(COPIES).find((copy) => new RegExp(`\\b${copy}\\b`).test(left));
  if (stillUsed) return { problem: `Something else in the note uses ${stillUsed}` };
  return { edits };
}
function fingerprint(text) {
  let a = 3735928559;
  let b = 1103547991;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    a = Math.imul(a ^ code, 2654435761);
    b = Math.imul(b ^ code, 1597334677);
  }
  a = Math.imul(a ^ a >>> 16, 2246822507) ^ Math.imul(b ^ b >>> 13, 3266489909);
  b = Math.imul(b ^ b >>> 16, 2246822507) ^ Math.imul(a ^ a >>> 13, 3266489909);
  return `${text.length}-${(b >>> 0).toString(16)}${(a >>> 0).toString(16)}`;
}

// src/converter.ts
var pause = () => new Promise((resolve) => window.setTimeout(resolve, 0));
async function eachNote(app, designFolder, wanted, progress, visit) {
  const files = app.vault.getMarkdownFiles().filter((file) => !file.path.startsWith(`${designFolder}/`) && wanted(app.metadataCache.getFileCache(file)));
  for (const [i, file] of files.entries()) {
    if (i % 100 === 0) {
      progress(i, files.length);
      await pause();
    }
    visit(file, await app.vault.cachedRead(file), app.metadataCache.getFileCache(file));
  }
}
var Converter = class {
  constructor(app, folder) {
    this.app = app;
    this.folder = folder;
  }
  async run(type, notes, progress) {
    const saved = {
      type,
      notes: notes.map(({ file, text, edits }) => ({
        path: file.path,
        before: fingerprint(text),
        after: fingerprint(applyEdits(text, edits)),
        edits: invertEdits(text, edits)
      }))
    };
    const { adapter } = this.app.vault;
    if (!await adapter.exists(this.folder)) await adapter.mkdir(this.folder);
    const name = (/* @__PURE__ */ new Date()).toISOString().replace(/[:.]/g, "-");
    await adapter.write((0, import_obsidian4.normalizePath)(`${this.folder}/${name}.json`), JSON.stringify(saved));
    return this.change(
      notes.map(({ file, text, edits }) => ({
        path: file.path,
        change: (current) => current === text ? applyEdits(current, edits) : null
      })),
      progress
    );
  }
  /** The latest run that hasn't been undone. */
  async last() {
    const { adapter } = this.app.vault;
    if (!await adapter.exists(this.folder)) return null;
    const files = (await adapter.list(this.folder)).files.filter((path) => path.endsWith(".json")).sort();
    for (const path of files.reverse()) {
      try {
        const saved = JSON.parse(await adapter.read(path));
        if (!saved.undone) return { path, saved };
      } catch (error) {
        console.error(`Campaign Infobox: couldn't read ${path}`, error);
      }
    }
    return null;
  }
  async undo(path, saved, progress) {
    const result = await this.change(
      saved.notes.map(({ path: path2, before, after, edits }) => ({
        path: path2,
        change: (current) => {
          const now = fingerprint(current);
          if (now === before) return current;
          return now === after ? applyEdits(current, edits) : null;
        }
      })),
      progress
    );
    await this.app.vault.adapter.write(path, JSON.stringify({ ...saved, undone: true }));
    return result;
  }
  /** `change` gives a note's new text, or null to leave it alone because it isn't as expected. */
  async change(notes, progress) {
    const result = { done: 0, skipped: [] };
    for (const [i, { path, change }] of notes.entries()) {
      if (i % 10 === 0) {
        progress(i, notes.length);
        await pause();
      }
      const file = this.app.vault.getAbstractFileByPath(path);
      let changed = false;
      try {
        if (file instanceof import_obsidian4.TFile) {
          await this.app.vault.process(file, (current) => {
            const next = change(current);
            changed = next !== null;
            return next ?? current;
          });
        }
      } catch (error) {
        changed = false;
        console.error(`Campaign Infobox: couldn't change ${path}`, error);
      }
      if (changed) result.done++;
      else result.skipped.push(path);
    }
    return result;
  }
};

// src/import.ts
var import_obsidian5 = require("obsidian");
var REPO = "Gizmo73/obsidian-infobox";
async function downloadDesigns() {
  const api = `https://api.github.com/repos/${REPO}`;
  const commit = (await (0, import_obsidian5.requestUrl)(`${api}/commits/main`)).json.sha;
  const files = (await (0, import_obsidian5.requestUrl)(`${api}/contents/designs?ref=${commit}`)).json;
  return Promise.all(
    files.filter((file) => file.type === "file" && /^[^\\/]+\.md$/.test(file.name)).map(async (file) => ({ name: file.name, text: (await (0, import_obsidian5.requestUrl)(file.download_url)).text }))
  );
}
async function importDesigns(app, folder) {
  try {
    const downloaded = await downloadDesigns();
    if (!app.vault.getAbstractFileByPath(folder)) await app.vault.createFolder(folder);
    let added = 0;
    const different = [];
    for (const { name, text } of downloaded) {
      const path = (0, import_obsidian5.normalizePath)(`${folder}/${name}`);
      const file = app.vault.getAbstractFileByPath(path);
      if (!file) {
        await app.vault.create(path, text);
        added++;
      } else if (file instanceof import_obsidian5.TFile && await app.vault.read(file) !== text) {
        different.push({ file, text });
      }
    }
    new import_obsidian5.Notice(
      added ? `Added ${added} infobox design${added === 1 ? "" : "s"} to ${folder}.` : "No new infobox designs to add."
    );
    if (different.length) new ReplaceModal(app, different).open();
  } catch (error) {
    console.error("Campaign Infobox: import failed", error);
    new import_obsidian5.Notice(`Couldn't import the infobox designs: ${error.message}`);
  }
}
var ReplaceModal = class extends import_obsidian5.Modal {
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
    new import_obsidian5.Setting(this.contentEl).addButton((button) => button.setButtonText("Keep mine").setCta().onClick(() => this.close())).addButton(
      (button) => button.setButtonText("Replace").setWarning().onClick(async () => {
        this.close();
        for (const { file, text } of this.different) await this.app.vault.modify(file, text);
        new import_obsidian5.Notice(`Replaced ${this.different.length} infobox design${this.different.length === 1 ? "" : "s"}.`);
      })
    );
  }
  onClose() {
    this.contentEl.empty();
  }
};

// src/jobs.ts
var import_obsidian6 = require("obsidian");

// src/repair.ts
var QUOTED = /^(\s*(?:- +|[\w][\w -]*: +))'([^"\\]*[^'"\\]'[^'"\\][^"\\]*)'\s*$/;
var NO_SPACE = /^([A-Za-z_][\w -]*):([^\s:/].*)$/;
var NO_VALUE = /^([A-Za-z_][\w -]*):\s*$/;
var LONE_VALUE = /^[\w.+-]+$/;
function repairProperties(text, parse) {
  const front = findFrontmatter(text);
  if (!front) return { problem: "Its properties have no end" };
  const edits = [];
  const lines = [...text.slice(front.start, front.end).matchAll(/([^\r\n]*)(?:\r?\n|$)/g)];
  for (let i = 0; i < lines.length; i++) {
    const [, line] = lines[i];
    const start = front.start + lines[i].index;
    const quoted = line.match(QUOTED);
    const noSpace = line.match(NO_SPACE);
    const next = lines[i + 1]?.[1].trim() ?? "";
    if (quoted) {
      edits.push({ start, end: start + line.length, insert: `${quoted[1]}"${quoted[2].replace(/''/g, "'")}"` });
    } else if (noSpace) {
      edits.push({ start, end: start + line.length, insert: `${noSpace[1]}: ${noSpace[2]}` });
    } else if (NO_VALUE.test(line) && LONE_VALUE.test(next) && next !== "-") {
      const end = front.start + lines[i + 1].index + lines[i + 1][1].length;
      edits.push({ start, end, insert: `${line.trimEnd()} ${next}` });
      i++;
    }
  }
  const fixed = applyEdits(text, edits);
  const after = findFrontmatter(fixed);
  try {
    const properties = after && parse(fixed.slice(after.start, after.end));
    if (!properties || typeof properties !== "object" || Array.isArray(properties)) throw new Error("they aren't a list of names and values");
  } catch (error) {
    return { problem: `Its properties need fixing by hand: ${error.message.split("\n")[0]}` };
  }
  return { edits };
}
function addTag(text, tag) {
  const front = findFrontmatter(text);
  const list2 = front && text.slice(front.start, front.end).match(/^tags:[ \t]*\r?\n((?:[ \t]*- [^\r\n]*(\r?\n))+)/im);
  if (!front || !list2) return { problem: "Its tags aren't written as a list, one on each line" };
  const at = front.start + (list2.index ?? 0) + list2[0].length;
  const indent = list2[1].match(/^[ \t]*/)[0];
  return { edits: [{ start: at, end: at, insert: `${indent}- ${tag}${list2[2]}` }] };
}

// src/jobs.ts
var NO_DESIGN = "No matching design";
function groupOf(groups, name) {
  const group = groups.get(name) ?? { ready: [], unsure: [] };
  groups.set(name, group);
  return group;
}
function sorted(groups, designs) {
  const place = (name) => designs.findIndex((design) => design.name === name) + 1 || Infinity;
  return new Map([...groups].sort(([a], [b]) => place(a) === place(b) ? 0 : place(a) - place(b)));
}
function convertJob(app, designs, designFolder) {
  return {
    title: "Convert old infoboxes",
    intro: "Swaps the old callout for the new infobox block, and removes the hidden blocks and copied properties it needed.",
    nothing: "There are no old infoboxes left.",
    verb: ["Convert", "Converted"],
    describe: (group) => `Converted boxes, ${group}`,
    needsDesigns: true,
    async find(progress) {
      const groups = /* @__PURE__ */ new Map();
      const mayHaveBox = (cache) => !cache || !!cache.sections?.some((section) => section.type === "callout");
      await eachNote(app, designFolder, mayHaveBox, progress, (file, text, cache) => {
        if (!/^>[ \t]*\[!infobox/m.test(text)) return;
        const properties = cache?.frontmatter;
        const design = properties && matchDesign(designs, properties);
        const group = groupOf(groups, design?.name ?? NO_DESIGN);
        if (!design) {
          const broken = !properties && /^---\r?\n(?!---)/.test(text);
          group.unsure.push({ file, reason: broken ? "Obsidian can't read its properties" : "No design matches its tags" });
          return;
        }
        const result = convertNote(text, properties, design);
        if ("problem" in result) group.unsure.push({ file, reason: result.problem });
        else group.ready.push({ file, text, edits: result.edits });
      });
      return sorted(groups, designs);
    }
  };
}
function repairJob(app, designFolder) {
  return {
    title: "Fix broken properties",
    intro: "Finds notes whose properties Obsidian can't read, and fixes common slips: an apostrophe inside single quotes, no space after a colon, or a value on the line below its name.",
    nothing: "Obsidian can read the properties of every note.",
    verb: ["Fix", "Fixed"],
    describe: () => "Fixed properties",
    async find(progress) {
      const groups = /* @__PURE__ */ new Map();
      await eachNote(app, designFolder, (cache) => !cache?.frontmatter, progress, (file, text) => {
        const front = findFrontmatter(text);
        if (!front) return;
        try {
          (0, import_obsidian6.parseYaml)(text.slice(front.start, front.end));
          return;
        } catch {
        }
        const group = groupOf(groups, "Broken properties");
        const result = repairProperties(text, import_obsidian6.parseYaml);
        if ("problem" in result) group.unsure.push({ file, reason: result.problem });
        else group.ready.push({ file, text, edits: result.edits });
      });
      return groups;
    }
  };
}
function templateFolders(app) {
  const { internalPlugins, plugins } = app;
  return [
    internalPlugins?.getPluginById?.("templates")?.instance?.options?.folder,
    plugins?.plugins?.["templater-obsidian"]?.settings?.templates_folder
  ].flatMap((folder) => folder && folder !== "/" ? [`${folder.replace(/\/$/, "")}/`] : []);
}
function tagJob(app, designs, designFolder, campaigns) {
  const choice = { name: "Tag to add", options: campaigns, value: campaigns[0] ?? "" };
  const dated = designs.filter(
    (design) => design.sections.some(({ rows }) => rows.some(({ source }) => /\byear\b/i.test(String(source.formula ?? ""))))
  );
  return {
    title: "Add missing campaign tags",
    intro: "Finds notes that can show an age but have no campaign tag, and adds the one you choose. Notes with broken properties aren't included, so fix those first.",
    nothing: "Every note that can show an age has a campaign tag.",
    verb: ["Tag", "Tagged"],
    describe: (group) => `Added the ${choice.value} tag, ${group}`,
    needsDesigns: true,
    choice,
    async find(progress) {
      const groups = /* @__PURE__ */ new Map();
      if (!campaigns.length) return groups;
      const templates = templateFolders(app);
      const known = new Set(campaigns.map((tag) => tag.toLowerCase()));
      await eachNote(app, designFolder, (cache) => !!cache?.frontmatter, progress, (file, text, cache) => {
        const properties = cache?.frontmatter ?? {};
        const design = matchDesign(designs, properties);
        if (!design || !dated.includes(design)) return;
        const tags = (0, import_obsidian6.parseFrontMatterTags)(properties) ?? [];
        if (tags.some((tag) => known.has(tag.slice(1).split("/")[0].toLowerCase()))) return;
        const group = groupOf(groups, design.name);
        if (templates.some((folder) => file.path.startsWith(folder))) {
          group.unsure.push({ file, reason: "It's a template, so every new note would get the tag" });
          return;
        }
        const result = addTag(text, choice.value);
        if ("problem" in result) group.unsure.push({ file, reason: result.problem });
        else group.ready.push({ file, text, edits: result.edits });
      });
      return sorted(groups, designs);
    }
  };
}

// src/job-modal.ts
var import_obsidian7 = require("obsidian");
var count = (number) => `${number} note${number === 1 ? "" : "s"}`;
var JobModal = class extends import_obsidian7.Modal {
  constructor(app, converter, job, hasDesigns) {
    super(app);
    this.converter = converter;
    this.job = job;
    this.hasDesigns = hasDesigns;
    this.groups = /* @__PURE__ */ new Map();
    this.type = "";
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
  busy(message) {
    this.contentEl.empty();
    const line = this.contentEl.createEl("p", { text: message });
    return (done, total) => line.setText(`${message} ${done} of ${total}`);
  }
  async refresh() {
    const { job } = this;
    if (job.needsDesigns && !this.hasDesigns) {
      this.contentEl.setText("There are no infobox designs yet. Import them in the settings first.");
      return;
    }
    this.groups = await job.find(this.busy("Looking through your notes\u2026"));
    const last = await this.converter.last();
    if (!this.groups.has(this.type)) this.type = this.groups.size === 1 ? [...this.groups.keys()][0] : "";
    const { contentEl } = this;
    contentEl.empty();
    contentEl.createEl("p", { text: `${job.intro} Back up your vault first.` });
    if (last) {
      const { path, saved } = last;
      new import_obsidian7.Setting(contentEl).setName("Undo the last change").setDesc(`${saved.type}, ${count(saved.notes.length)}. Notes you've edited since are left alone.`).addButton(
        (button) => button.setButtonText("Undo").onClick(
          () => this.work("Undoing\u2026", "Undid", (progress) => this.converter.undo(path, saved, progress))
        )
      );
    }
    if (!this.groups.size) {
      contentEl.createEl("p", { text: job.nothing });
      return;
    }
    const { choice } = job;
    if (choice) {
      new import_obsidian7.Setting(contentEl).setName(choice.name).addDropdown((dropdown) => {
        for (const option of choice.options) dropdown.addOption(option, option);
        dropdown.setValue(choice.value).onChange((value) => {
          choice.value = value;
          void this.refresh();
        });
      });
    }
    const body = createDiv();
    new import_obsidian7.Setting(contentEl).setName("Type of note").addDropdown((dropdown) => {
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
  showType(body) {
    body.empty();
    const group = this.groups.get(this.type);
    if (!group) return;
    if (group.unsure.length) {
      body.createEl("h4", { text: `${count(group.unsure.length)} to check by hand` });
      body.createEl("p", { cls: "setting-item-description", text: "These won't be changed." });
      const list3 = body.createEl("ul");
      for (const { file, reason } of group.unsure) {
        const item = list3.createEl("li");
        this.link(item, file);
        item.appendText(`: ${reason}`);
      }
    }
    if (!group.ready.length) return;
    const chosen = new Set(group.ready);
    body.createEl("h4", { text: `${count(group.ready.length)} ready` });
    body.createEl("p", { cls: "setting-item-description", text: "Select a note's name to see its changes." });
    const boxes = [];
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
    const list2 = body.createDiv({ cls: "cinfobox-convert-list" });
    for (const note of group.ready) {
      const row = list2.createDiv({ cls: "cinfobox-convert-note" });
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
      void this.work("Changing notes\u2026", job.verb[1], (progress) => this.converter.run(type, notes, progress));
    });
    update();
  }
  showChanges(details, { text, edits }) {
    const changes = details.createEl("pre");
    for (const { start, end, insert } of edits) {
      const removed = end > start && text.slice(start, end).replace(/\r/g, "").replace(/\n$/, "");
      if (removed !== false) for (const line of removed.split("\n")) changes.createDiv({ cls: "cinfobox-removed", text: `- ${line}` });
      if (insert) for (const line of insert.replace(/\r?\n$/, "").split(/\r?\n/)) changes.createDiv({ cls: "cinfobox-added", text: `+ ${line}` });
    }
  }
  link(parent, file) {
    const link = parent.createEl("a", { text: file.basename, href: "#" });
    link.addEventListener("click", (event) => {
      event.preventDefault();
      this.close();
      void this.app.workspace.getLeaf("tab").openFile(file);
    });
  }
  async work(message, finished, job) {
    try {
      const { done, skipped } = await job(this.busy(message));
      const left = skipped.length ? ` Left ${count(skipped.length)} alone, as they'd changed or moved: ${skipped.slice(0, 5).join(", ")}${skipped.length > 5 ? " and more" : ""}.` : "";
      if (skipped.length) console.warn("Campaign Infobox: notes left alone", skipped);
      new import_obsidian7.Notice(`${finished} ${count(done)}.${left}`, skipped.length ? 0 : void 0);
    } catch (error) {
      console.error("Campaign Infobox: changing notes failed", error);
      new import_obsidian7.Notice(`That didn't work: ${error.message}`, 0);
    }
    await new Promise((resolve) => window.setTimeout(resolve, 500));
    if (this.contentEl.isConnected) await this.refresh();
  }
};

// src/main.ts
var DEFAULTS = { designFolder: "Infobox designs", yearNote: "Vault Hub", campaignTags: "LiS, CoS, FH, OS" };
var InfoboxPlugin = class extends import_obsidian8.Plugin {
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
    this.addCommand({
      id: "fix-broken-properties",
      name: "Fix broken properties",
      callback: () => this.openRepair()
    });
    this.addCommand({
      id: "add-campaign-tags",
      name: "Add missing campaign tags",
      callback: () => this.openTagger()
    });
    this.addCommand({
      id: "convert-old-infoboxes",
      name: "Convert old infoboxes",
      callback: () => this.openConverter()
    });
    this.app.workspace.onLayoutReady(() => {
      void this.reloadDesigns();
      const reload = (0, import_obsidian8.debounce)(() => void this.reloadDesigns(), 300, true);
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
  openRepair() {
    this.openJob(repairJob(this.app, this.settings.designFolder));
  }
  openTagger() {
    const tags = this.settings.campaignTags.split(/[\s,]+/).map((tag) => tag.replace(/^#/, "")).filter(Boolean);
    this.openJob(tagJob(this.app, this.designs, this.settings.designFolder, tags));
  }
  openConverter() {
    this.openJob(convertJob(this.app, this.designs, this.settings.designFolder));
  }
  openJob(job) {
    const folder = `${this.manifest.dir ?? `${this.app.vault.configDir}/plugins/${this.manifest.id}`}/conversions`;
    new JobModal(this.app, new Converter(this.app, folder), job, this.designs.length > 0).open();
  }
  async reloadDesigns() {
    const { designs, errors } = await loadDesigns(this.app, this.settings.designFolder);
    this.designs = designs;
    this.designErrors = errors;
    for (const error of errors) console.warn(`Campaign Infobox: ${error}`);
    for (const box of this.boxes) box.draw(true);
  }
  async setDesignFolder(value) {
    const path = value.trim() ? (0, import_obsidian8.normalizePath)(value.trim()) : "";
    this.settings.designFolder = path && path !== "/" ? path : DEFAULTS.designFolder;
    await this.saveData(this.settings);
    await this.reloadDesigns();
  }
  async setCampaignTags(value) {
    this.settings.campaignTags = value.trim() || DEFAULTS.campaignTags;
    await this.saveData(this.settings);
  }
  async setYearNote(value) {
    this.settings.yearNote = value.trim().replace(/\.md$/, "") || DEFAULTS.yearNote;
    await this.saveData(this.settings);
    for (const box of this.boxes) box.draw();
  }
};
var InfoboxSettings = class extends import_obsidian8.PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }
  display() {
    const { containerEl, plugin } = this;
    containerEl.empty();
    new import_obsidian8.Setting(containerEl).setName("Design folder").setDesc("The folder in your vault that holds the infobox designs, one note each.").addText((text) => {
      text.setPlaceholder(DEFAULTS.designFolder).setValue(plugin.settings.designFolder);
      text.onChange((value) => void plugin.setDesignFolder(value));
      new FolderSuggest(this.app, text.inputEl, (path) => {
        text.setValue(path);
        void plugin.setDesignFolder(path);
      });
    });
    new import_obsidian8.Setting(containerEl).setName("Import designs").setDesc("Download the design notes from the plugin's GitHub repo into the design folder. It asks before replacing any of yours.").addButton(
      (button) => button.setButtonText("Import").onClick(async () => {
        button.setDisabled(true);
        await importDesigns(this.app, plugin.settings.designFolder);
        await plugin.reloadDesigns();
        this.display();
      })
    );
    new import_obsidian8.Setting(containerEl).setName("Campaign years note").setDesc("The note with the current year of each campaign, in properties such as year-LiS. The ending matches the campaign's tag.").addText(
      (text) => text.setPlaceholder(DEFAULTS.yearNote).setValue(plugin.settings.yearNote).onChange((value) => void plugin.setYearNote(value))
    );
    new import_obsidian8.Setting(containerEl).setName("Campaign tags").setDesc("The tags that say which campaign a note belongs to, separated by commas.").addText(
      (text) => text.setPlaceholder(DEFAULTS.campaignTags).setValue(plugin.settings.campaignTags).onChange((value) => void plugin.setCampaignTags(value))
    );
    new import_obsidian8.Setting(containerEl).setName("Fix broken properties").setDesc("Fix common slips in notes whose properties Obsidian can't read. You see the changes first, and can undo them.").addButton((button) => button.setButtonText("Open").onClick(() => plugin.openRepair()));
    new import_obsidian8.Setting(containerEl).setName("Add missing campaign tags").setDesc("Tag the notes that need a campaign to work out an age. You see the changes first, and can undo them.").addButton((button) => button.setButtonText("Open").onClick(() => plugin.openTagger()));
    new import_obsidian8.Setting(containerEl).setName("Convert old infoboxes").setDesc("Swap the old infobox callouts for the new block, one type of note at a time. You see the changes first, and can undo them.").addButton((button) => button.setButtonText("Open").onClick(() => plugin.openConverter()));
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
var FolderSuggest = class extends import_obsidian8.AbstractInputSuggest {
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
