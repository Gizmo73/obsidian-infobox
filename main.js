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
var import_obsidian3 = require("obsidian");

// src/designs.ts
var import_obsidian = require("obsidian");

// designs/Creature.md
var Creature_default = "```yaml\norder: 40\ntag: Creature\nimages:\n  - art\nsections:\n  - Details:\n      - Aliases: aliases\n      - Type: { statblock: type, or: type }\n      - Environment: { statblock: environment, or: environment }\n      - Challenge Rating: { statblock: [cr, cr_role], or: [cr, creatureRole] }\n```\n";

// designs/Deity.md
var Deity_default = "```yaml\norder: 10\ntag: Deity\nimages:\n  - artSymbol: Symbol\n  - art: Portrait\nsections:\n  - Bio:\n      - Power: deityPower\n      - Aliases: aliases\n      - Alignment: Alignment\n      - Gender: gender\n      - Portfolio: portfolio\n  - Info:\n      - Symbol: Symbol\n      - Domains: Domains\n      - Organisations: organisations\n      - Worshippers: worshippers\n      - Adjectives: adjectives\n      - Condition: condition\n      - Current Location: currentLocation\n```\n";

// designs/District.md
var District_default = "```yaml\norder: 52\ntag: District\nimages:\n  - art\nsections:\n  - Info:\n      - Aliases: aliases\n      - Type: districtType\n      - Dominion: organisations\n      - Location: currentLocation\n```\n";

// designs/Geography.md
var Geography_default = "```yaml\norder: 54\ntag: Geography\nimages:\n  - art\nsections:\n  - Info:\n      - Aliases: aliases\n      - Terrain: geographyType\n      - Dominion: organisations\n      - Location: currentLocation\n```\n";

// designs/Landmass.md
var Landmass_default = "```yaml\norder: 56\ntag: Landmass\nimages:\n  - art\nsections:\n  - Info:\n      - Aliases: aliases\n      - Type: landmassType\n      - Dominion: organisations\n      - Location: currentLocation\n```\n";

// designs/Letter.md
var Letter_default = "```yaml\norder: 80\ntag: Letter\nsections:\n  - Details:\n      - Previous Letter: previousLetter\n      - Next Letter: nextLetter\n      - In Possession Of: holder\n      - Delivery Due Date: { formula: \"[fc-date.day] + ' ' + [fc-date.month]\" }\n      - Status: letterStatus\n```\n";

// designs/Literature.md
var Literature_default = "```yaml\norder: 90\ntag: Literature\nsections:\n  - Details:\n      - Literature Type: literatureType\n      - Author: Author\n      - Price (SP): Price (SP)\n      - In Possession Of: holder\n```\n";

// designs/Locale.md
var Locale_default = "```yaml\norder: 53\ntag: Locale\nimages:\n  - art\nsections:\n  - Info:\n      - Aliases: aliases\n      - Locale Type: localeType\n      - Dominion: organisations\n      - Location: currentLocation\n```\n";

// designs/NPC.md
var NPC_default = '```yaml\norder: 30\ntag: NPC\nimages:\n  - art: Standard\n  - art1: Alternative\nsections:\n  - Bio:\n      - Voice: Voice\n      - Gender: gender\n      - Species: species\n      - Age: { formula: "(died or year) - born" }\n      - Pronouns: pronouns\n      - Sexuality: sexuality\n      - Aliases: aliases\n      - Titles: titles\n  - Dates:\n      - Born: born\n      - Died: died\n  - Family-:\n      - Mother: mother\n      - Father: father\n      - Married: { lineage: marriages }\n      - Children: { lineage: children }\n      - Raised by: raised by\n  - Info:\n      - Languages: languages\n      - Occupations: occupation\n      - Organisations: organisations\n      - Religions: religions\n      - Condition: condition\n      - Current Location: currentLocation\n```\n';

// designs/Organisation.md
var Organisation_default = "```yaml\norder: 60\ntag: Organisation\nimages:\n  - art\nsections:\n  - Details:\n      - Aliases: aliases\n      - Type: organisationTypes\n      - Worship: worship\n      - HQ: hq\n  - Structure:\n      - Hierarchy: hierarchy\n      - Heads: heads\n      - Stewards: stewards\n      - Parent organisations: organisations\n```\n";

// designs/Plane.md
var Plane_default = "```yaml\norder: 58\ntag: Plane\nimages:\n  - art\nsections:\n  - Info:\n      - Aliases: aliases\n      - Dominion: organisations\n      - Location: currentLocation\n```\n";

// designs/Player.md
var Player_default = '```yaml\norder: 20\ntag: Character\nimages:\n  - art\nsections:\n  - Bio:\n      - Aliases: aliases\n      - Titles: titles\n      - Species: species\n      - Gender: gender\n      - Pronouns: pronouns\n      - Sexuality: sexuality\n      - Class: class\n      - Age: { formula: "(died or year) - born" }\n  - Family-:\n      - Mother: mother\n      - Father: father\n      - Married: { lineage: marriages }\n      - Children: { lineage: children }\n      - Raised by: raised by\n  - Info:\n      - Languages: languages\n      - Occupations: occupation\n      - Organisations: organisations\n      - Religions: religions\n      - Condition: condition\n      - Current Location: currentLocation\n```\n';

// designs/Point of Interest.md
var Point_of_Interest_default = '```yaml\norder: 51\ntag: POI\nimages:\n  - art\nsections:\n  - Info:\n      - Aliases: aliases\n      - Type: poiType\n      - Dominion: organisations\n      - Owners: owners\n      - Assistants: assistants\n      - Location: currentLocation\n  - "[[Travel Calculator]]":\n      - Arrival Time: { note: Travel Calculator, field: arrivalTime }\n```\n';

// designs/Region.md
var Region_default = "```yaml\norder: 55\ntag: Region\nimages:\n  - art\nsections:\n  - Info:\n      - Aliases: aliases\n      - Dominion: organisations\n      - Location: currentLocation\n```\n";

// designs/Settlement.md
var Settlement_default = '```yaml\norder: 50\ntag: Settlement\nimages:\n  - art\nsections:\n  - Info:\n      - Aliases: aliases\n      - Type: settlementType\n      - Defences: defence\n      - Location: currentLocation\n  - Demographics:\n      - Rulers: rulers\n      - Leaders: leaders\n      - Dominion: organisations\n      - Population: population\n  - "[[Travel Calculator]]":\n      - Arrival Time: { note: Travel Calculator, field: arrivalTime }\n```\n';

// designs/Vehicle.md
var Vehicle_default = "```yaml\norder: 70\ntag: Vehicle\nimages:\n  - art\nsections:\n  - Details:\n      - Aliases: aliases\n      - Type: vehicleType\n      - Rarity: rarity\n      - Owners: owners\n      - Assistants: assistants\n      - Organisations: organisations\n      - Location: currentLocation\n```\n";

// designs/World.md
var World_default = "```yaml\norder: 57\ntag: World\nimages:\n  - art\nsections:\n  - Info:\n      - Aliases: aliases\n      - Type: worldType\n      - Dominion: organisations\n      - Location: currentLocation\n```\n";

// src/built-in.ts
var BUILT_IN = {
  Creature: Creature_default,
  Deity: Deity_default,
  District: District_default,
  Geography: Geography_default,
  Landmass: Landmass_default,
  Letter: Letter_default,
  Literature: Literature_default,
  Locale: Locale_default,
  NPC: NPC_default,
  Organisation: Organisation_default,
  Plane: Plane_default,
  Player: Player_default,
  "Point of Interest": Point_of_Interest_default,
  Region: Region_default,
  Settlement: Settlement_default,
  Vehicle: Vehicle_default,
  World: World_default
};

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

// src/pick.ts
function withBuiltIn(own, broken, builtIn) {
  const names = new Set([...own.map((design) => design.name), ...broken].map((name) => name.toLowerCase()));
  const tags = new Set(own.map((design) => design.tag.toLowerCase()));
  const rest = builtIn.filter(({ name, tag }) => !names.has(name.toLowerCase()) && !tags.has(tag.toLowerCase()));
  return [...own, ...rest].sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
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
  const own = [];
  const broken = [];
  const errors = [];
  const folder = app.vault.getAbstractFileByPath((0, import_obsidian.normalizePath)(folderPath));
  if (folder instanceof import_obsidian.TFolder) {
    for (const file of folder.children) {
      if (!(file instanceof import_obsidian.TFile) || file.extension !== "md") continue;
      try {
        const design = parseDesign(file.basename, await app.vault.cachedRead(file));
        own.push(design);
        for (const { label, formula } of design.sections.flatMap((section) => section.rows)) {
          if (formula instanceof Error) errors.push(`${file.basename}, ${label}: ${formula.message}`);
        }
      } catch (error) {
        broken.push(file.basename);
        errors.push(`${file.basename}: ${error.message}`);
      }
    }
  }
  const builtIn = Object.entries(BUILT_IN).map(([name, text]) => parseDesign(name, text));
  return { designs: withBuiltIn(own, broken, builtIn), own: own.map((design) => design.name), errors };
}

// src/values.ts
var isEmpty = (value) => value == null || value === "" || Array.isArray(value) && value.every(isEmpty);
function parseLink(value) {
  const match = typeof value === "string" && value.trim().match(/^!?\[\[([^\]|]+)(?:\|([^\]]*))?\]\]$/);
  return match ? { path: match[1].trim(), text: (match[2] ?? "").trim() } : null;
}
var isPlaceholder = (value) => /^placeholder/i.test((parseLink(value)?.path ?? value).split("/").pop() ?? "");
var alternativeName = (number) => number > 1 ? `Alternative ${number}` : "Alternative";

// src/extended.ts
var BESTIARY_UPDATED = "fantasy-statblocks:bestiary:updated";
var isExtending = (statblock) => !!statblock && !(statblock instanceof Error) && !isEmpty(statblock.extends);
function withExtended(statblock, bestiary = window.FantasyStatblocks) {
  if (!isExtending(statblock) || !bestiary?.isResolved()) return statblock;
  const names = [statblock.extends].flat().map(String).reverse();
  const inherited = Object.assign({}, ...names.map((name) => bestiary.getCreatureFromBestiary(name)));
  const links = (value) => typeof value === "string" ? bestiary.stringifyLinks(value) : Array.isArray(value) ? value.map(links) : value;
  for (const field of Object.keys(inherited)) inherited[field] = links(inherited[field]);
  return { ...inherited, ...statblock };
}

// src/lineage.ts
function findLineage(app) {
  const { plugins } = app;
  return plugins?.plugins?.["lineage-family-tree"]?.api ?? null;
}
var link = ({ name, path }) => path ? `[[${path.replace(/\.md$/, "")}|${name}]]` : `[[${name}]]`;
function listMarriages(lineage, path, own) {
  const row = (year, spouse) => `${year ?? "?"} to ${spouse}`;
  if (lineage) return lineage.marriages(path).map((spouse) => row(spouse.year, link(spouse)));
  const years = [findProperty(own, "married")].flat();
  return [findProperty(own, "spouse")].flat().map((spouse, i) => ({ spouse, year: isEmpty(years[i]) ? NaN : Number(years[i]) })).filter(({ spouse }) => !isEmpty(spouse)).map(({ spouse, year }) => ({ spouse: String(spouse), year: Number.isInteger(year) ? year : null })).sort((a, b) => (a.year ?? Infinity) - (b.year ?? Infinity) || a.spouse.localeCompare(b.spouse)).map(({ spouse, year }) => row(year, spouse));
}
function listChildren(lineage, path) {
  return lineage?.children(path).map(link) ?? [];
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
    /** Set once the box shows marriages or children, which can change when someone else's note does. */
    this.lineage = null;
    this.stopLineage = () => {
    };
    this.missingImage = false;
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
    this.registerEvent(
      this.plugin.app.workspace.on(BESTIARY_UPDATED, () => {
        if (isExtending(this.statblock)) this.drawSoon();
      })
    );
    this.draw();
  }
  onunload() {
    this.plugin.boxes.delete(this);
    this.stopLineage();
    this.drawSoon.cancel();
  }
  /** Obsidian may keep the box when its note gets another name. */
  renamed(from, to) {
    if (this.sourcePath !== from) return;
    this.sourcePath = to;
    this.drawSoon();
  }
  retryImages() {
    if (this.missingImage) this.draw();
  }
  family(rows, own) {
    const lineage = findLineage(this.plugin.app);
    if (lineage !== this.lineage) {
      this.stopLineage();
      this.lineage = lineage;
      this.stopLineage = lineage?.onChange(() => this.drawSoon()) ?? (() => {
      });
    }
    return rows === "children" ? listChildren(lineage, this.sourcePath) : listMarriages(lineage, this.sourcePath, own);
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
    const match = matchDesign(designs, properties);
    if (match) return match;
    if (this.plugin.designErrors.length) return `There's a mistake in your infobox designs. ${this.plugin.designErrors.join(" ")}`;
    const tags = [...new Set(designs.map((design) => design.tag))].sort().join(", ");
    return `Give this note one of these tags for its infobox: ${tags}. Or name a design in the block, such as "design: NPC".`;
  }
  read(source, own) {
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
  join(values, fields) {
    const filled = [fields].flat().map((field) => findProperty(values, field)).filter((value) => !isEmpty(value));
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
    this.missingImage = images.some(({ src }) => !src);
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
    return shown.map(({ tab, value }, i) => ({ tab: isEmpty(custom[i]) ? tab : String(custom[i]), value, src: this.findImage(value) }));
  }
  drawImages(box, images) {
    if (images.length < 2) {
      if (images.length) this.drawImage(box, images[0]);
      return;
    }
    const bar = box.createDiv({ cls: "cinfobox-tabs", attr: { role: "tablist", "data-ignore-swipe": "true" } });
    const tabs = images.map(({ tab }) => bar.createDiv({ cls: "cinfobox-tab", text: tab, attr: { role: "tab" } }));
    const panels = images.map((image) => this.drawImage(box, image));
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
  findImage(value) {
    const { app } = this.plugin;
    const path = parseLink(value)?.path ?? value;
    const file = app.metadataCache.getFirstLinkpathDest(path, this.sourcePath);
    if (file instanceof import_obsidian3.TFile) return app.vault.getResourcePath(file);
    return /^https?:\/\//.test(path) ? path : null;
  }
  drawImage(box, { value, src }) {
    const link2 = parseLink(value);
    const figure = box.createEl("figure", { cls: "cinfobox-image" });
    if (src) figure.createEl("img", { attr: { src, alt: link2?.text ?? "" } });
    else figure.createDiv({ cls: "cinfobox-error", text: `Image not found: ${link2?.path ?? value}` });
    if (link2?.text) figure.createEl("figcaption", { text: link2.text });
    return figure;
  }
  drawSection(box, section) {
    const key = `${this.sourcePath}
${section.title}`;
    const details = box.createEl("details", { cls: "cinfobox-section" });
    details.open = this.plugin.openSections.get(key) ?? !section.closed;
    const summary = details.createEl("summary");
    summary.addEventListener("click", () => this.plugin.openSections.set(key, !details.open));
    this.drawValue(summary, section.title);
    return details.createDiv({ cls: "cinfobox-rows" });
  }
  drawValue(parent, value) {
    const text = typeof value === "object" ? JSON.stringify(value) : String(value);
    for (const part of text.split(/(\[\[[^\]]+\]\])/)) {
      const link2 = parseLink(part);
      if (link2) this.drawLink(parent, link2.path, link2.text || link2.path);
      else if (part) parent.appendText(part);
    }
  }
  drawLink(parent, path, text) {
    const { app } = this.plugin;
    const link2 = parent.createEl("a", {
      cls: "internal-link",
      text,
      href: path,
      attr: { "data-href": path }
    });
    const target = path.split("#")[0];
    if (target && !app.metadataCache.getFirstLinkpathDest(target, this.sourcePath)) link2.addClass("is-unresolved");
    const open = (event) => {
      event.preventDefault();
      event.stopPropagation();
      void app.workspace.openLinkText(path, this.sourcePath, import_obsidian3.Keymap.isModEvent(event));
    };
    link2.addEventListener("click", open);
    link2.addEventListener("auxclick", (event) => {
      if (event.button === 1) open(event);
    });
    link2.addEventListener("mouseover", (event) => {
      event.stopPropagation();
      app.workspace.trigger("hover-link", {
        event,
        source: "preview",
        hoverParent: this,
        targetEl: link2,
        linktext: path,
        sourcePath: this.sourcePath
      });
    });
  }
};

// src/insert.ts
var PROPERTIES = /^---[ \t]*\r?\n(?:[\s\S]*?\r?\n)?---[ \t]*(?:\r?\n|$)/;
var BLOCK2 = /^[ \t]*(?:`{3,}|~{3,})[ \t]*infobox[ \t]*$/m;
function placeInfobox(note, design) {
  const existing = note.replace(/\r/g, " ").search(BLOCK2);
  if (existing >= 0) return { at: existing };
  const properties = note.match(PROPERTIES)?.[0] ?? "";
  const rest = note.slice(properties.length);
  const before = !properties ? "" : properties.endsWith("\n") ? "\n" : "\n\n";
  const after = /^[ \t]*(\r?\n|$)/.test(rest) ? "\n" : "\n\n";
  return { at: properties.length, text: `${before}\`\`\`infobox
${design ? `design: ${design}
` : ""}\`\`\`${after}` };
}

// src/main.ts
var DEFAULTS = { designFolder: "Infobox designs", yearNote: "Vault Hub" };
var InfoboxPlugin = class extends import_obsidian4.Plugin {
  constructor() {
    super(...arguments);
    this.settings = { ...DEFAULTS };
    this.designs = [];
    /** The names of those from the design folder. */
    this.ownDesigns = [];
    this.designErrors = [];
    this.boxes = /* @__PURE__ */ new Set();
    /** Which sections were opened or closed by hand. Forgotten when Obsidian closes. */
    this.openSections = /* @__PURE__ */ new Map();
  }
  async onload() {
    const saved = await this.loadData() ?? {};
    this.settings = {
      designFolder: saved.designFolder ?? DEFAULTS.designFolder,
      yearNote: saved.yearNote ?? DEFAULTS.yearNote
    };
    this.addSettingTab(new InfoboxSettings(this.app, this));
    this.registerMarkdownCodeBlockProcessor("infobox", (code, el, ctx) => {
      ctx.addChild(new Infobox(el, this, ctx.sourcePath, code));
    });
    this.addCommand({
      id: "insert-infobox",
      name: "Insert infobox",
      editorCallback: (editor, { file }) => this.insertInfobox(editor, file)
    });
    this.app.workspace.onLayoutReady(() => {
      void this.reloadDesigns();
      const reload = (0, import_obsidian4.debounce)(() => void this.reloadDesigns(), 300, true);
      const check = (path) => {
        if (path.startsWith(`${this.settings.designFolder}/`)) reload();
      };
      const { vault } = this.app;
      const retry = (0, import_obsidian4.debounce)(() => {
        for (const box of this.boxes) box.retryImages();
      }, 500, true);
      this.registerEvent(
        vault.on("create", (file) => {
          check(file.path);
          retry();
        })
      );
      this.registerEvent(vault.on("modify", (file) => check(file.path)));
      this.registerEvent(vault.on("delete", (file) => check(file.path)));
      this.registerEvent(
        vault.on("rename", (file, oldPath) => {
          check(file.path);
          check(oldPath);
          for (const box of this.boxes) box.renamed(oldPath, file.path);
          retry();
        })
      );
    });
  }
  /** Without a design for the note's tags, it asks which one to use. */
  insertInfobox(editor, file) {
    const insert = (design) => {
      const { at, text } = placeInfobox(editor.getValue(), design);
      const from = editor.offsetToPos(at);
      if (text) editor.replaceRange(text, from);
      else {
        new import_obsidian4.Notice("This note has an infobox already.");
        editor.setCursor(from);
        editor.scrollIntoView({ from, to: from }, true);
      }
    };
    const properties = (file && this.app.metadataCache.getFileCache(file)?.frontmatter) ?? {};
    if (!placeInfobox(editor.getValue()).text || matchDesign(this.designs, properties)) insert();
    else new DesignModal(this.app, this.designs, (design) => insert(design.name)).open();
  }
  /** Puts a built-in design in the design folder, if it isn't there yet, and opens it. */
  async editDesign(name) {
    const { vault, workspace } = this.app;
    const folder = this.settings.designFolder;
    const path = (0, import_obsidian4.normalizePath)(`${folder}/${name}.md`);
    try {
      let file = vault.getAbstractFileByPath(path);
      if (!file) {
        if (!vault.getAbstractFileByPath(folder)) await vault.createFolder(folder);
        file = await vault.create(path, BUILT_IN[name]);
      }
      if (file instanceof import_obsidian4.TFile) await workspace.getLeaf("tab").openFile(file);
      return true;
    } catch (error) {
      new import_obsidian4.Notice(`Couldn't add the design to ${folder}: ${error.message}`);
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
  async setDesignFolder(value) {
    const path = value.trim() ? (0, import_obsidian4.normalizePath)(value.trim()) : "";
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
var DesignModal = class extends import_obsidian4.FuzzySuggestModal {
  constructor(app, designs, choose) {
    super(app);
    this.designs = designs;
    this.choose = choose;
    this.setPlaceholder("What is this note about?");
  }
  getItems() {
    return this.designs;
  }
  getItemText(design) {
    return design.name;
  }
  onChooseItem(design) {
    this.choose(design);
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
    const setFolder = (0, import_obsidian4.debounce)(async (value) => {
      await plugin.setDesignFolder(value);
      this.showDesigns(status);
    }, 500, true);
    new import_obsidian4.Setting(containerEl).setName("Design folder").setDesc("Where your own designs are, one note each. They're used instead of the built-in ones with the same name or tag. It can be empty.").addText((text) => {
      text.setPlaceholder(DEFAULTS.designFolder).setValue(plugin.settings.designFolder);
      text.onChange((value) => setFolder(value));
      new FolderSuggest(this.app, text.inputEl, (path) => {
        text.setValue(path);
        setFolder(path);
      });
    });
    let name = Object.keys(BUILT_IN)[0];
    new import_obsidian4.Setting(containerEl).setName("Change a design").setDesc("Opens the design's note. A built-in design is copied to your design folder first.").addDropdown((dropdown) => {
      for (const design of Object.keys(BUILT_IN)) dropdown.addOption(design, design);
      dropdown.setValue(name).onChange((value) => name = value);
    }).addButton(
      (button) => button.setButtonText("Edit").onClick(async () => {
        if (await plugin.editDesign(name)) this.app.setting?.close();
      })
    );
    new import_obsidian4.Setting(containerEl).setName("Campaign years note").setDesc("For ages: the note with the current year of each campaign, in properties such as year-LiS. The ending matches the campaign's tag.").addText(
      (text) => text.setPlaceholder(DEFAULTS.yearNote).setValue(plugin.settings.yearNote).onChange((value) => void plugin.setYearNote(value))
    );
    const status = containerEl.createDiv({ cls: "setting-item-description" });
    this.showDesigns(status);
  }
  showDesigns(status) {
    const { designs, ownDesigns, designErrors } = this.plugin;
    const builtIn = designs.map((design) => design.name).filter((name) => !ownDesigns.includes(name));
    status.empty();
    if (ownDesigns.length) status.createEl("p", { text: `Your designs: ${[...ownDesigns].sort().join(", ")}.` });
    if (builtIn.length) status.createEl("p", { text: `Built-in designs in use: ${builtIn.sort().join(", ")}.` });
    if (designErrors.length) {
      status.createEl("p", { text: "Problems in your designs:" });
      const list2 = status.createEl("ul");
      for (const error of designErrors) list2.createEl("li", { text: error });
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
