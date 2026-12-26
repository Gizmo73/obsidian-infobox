import { parseFrontMatterTags, parseYaml, TFile, TFolder, normalizePath } from "obsidian";
import type { App } from "obsidian";
import { BUILT_IN } from "./built-in";
import { parseFormula, type Formula } from "./formula";
import { withBuiltIn } from "./pick";

/** What a row shows. A plain property name in a design becomes `{ field }`. */
export interface Source {
	field?: string;
	note?: string;
	formula?: string;
	statblock?: string | string[];
	or?: string | string[];
	/** `marriages` or `children`, from the Lineage Family Tree plugin. */
	lineage?: string;
}

export interface Row {
	label: string;
	source: Source;
	/** The formula ready to run, or what's wrong with how it's written. */
	formula?: Formula | Error;
}

export interface Section {
	title: string;
	closed: boolean;
	rows: Row[];
}

export interface Design {
	name: string;
	order: number;
	tag: string;
	images: { field: string; tab: string }[];
	sections: Section[];
}

function prepareFormula(source: unknown): Formula | Error {
	try {
		return parseFormula(String(source));
	} catch (error) {
		return error as Error;
	}
}

/** Every entry in a design list is a single `name: value` pair, or just a name. */
function pair(entry: unknown, where: string): [string, unknown] {
	if (typeof entry === "string") return [entry, null];
	if (entry && typeof entry === "object") {
		const pairs = Object.entries(entry);
		if (pairs.length === 1) return pairs[0];
	}
	throw new Error(`Each line in ${where} needs one name and one value`);
}

function list(value: unknown, where: string): unknown[] {
	if (value == null) return [];
	if (!Array.isArray(value)) throw new Error(`${where} should be a list`);
	return value;
}

export function parseDesign(name: string, text: string): Design {
	const block = text.match(/^```ya?ml[ \t]*\r?\n([\s\S]*?)^```/m);
	if (!block) throw new Error("No yaml block found");
	const raw = parseYaml(block[1]);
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
						const { formula } = source as Source;
						return {
							label,
							source: source as Source,
							formula: formula == null ? undefined : prepareFormula(formula),
						};
					}
					return { label, source: { field: source == null ? label : String(source) } };
				}),
			};
		}),
	};
}

/** The first design, in order, whose tag the note has. */
export function matchDesign(designs: Design[], properties: Record<string, unknown>): Design | undefined {
	const tags = (parseFrontMatterTags(properties) ?? []).map((tag) => tag.slice(1).toLowerCase());
	return designs.find((design) => tags.includes(design.tag.toLowerCase()));
}

/** The designs in the folder, and the built-in ones they don't replace. */
export async function loadDesigns(app: App, folderPath: string) {
	const own: Design[] = [];
	const broken: string[] = [];
	const errors: string[] = [];
	const folder = app.vault.getAbstractFileByPath(normalizePath(folderPath));
	if (folder instanceof TFolder) {
		for (const file of folder.children) {
			if (!(file instanceof TFile) || file.extension !== "md") continue;
			try {
				const design = parseDesign(file.basename, await app.vault.cachedRead(file));
				own.push(design);
				for (const { label, formula } of design.sections.flatMap((section) => section.rows)) {
					if (formula instanceof Error) errors.push(`${file.basename}, ${label}: ${formula.message}`);
				}
			} catch (error) {
				broken.push(file.basename);
				errors.push(`${file.basename}: ${(error as Error).message}`);
			}
		}
	}
	const builtIn = Object.entries(BUILT_IN).map(([name, text]) => parseDesign(name, text));
	return { designs: withBuiltIn(own, broken, builtIn), own: own.map((design) => design.name), errors };
}
