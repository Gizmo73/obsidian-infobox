import type { Design } from "./designs";
import { findProperty } from "./formula.ts";
import { alternativeName, isEmpty, isPlaceholder } from "./values.ts";

/** Replaces the text from `start` to `end` with `insert`. */
export interface Edit {
	start: number;
	end: number;
	insert: string;
}

export type Conversion = { edits: Edit[] } | { problem: string };

/** The old boxes showed copies of these lists, which hidden blocks at the end of the note kept up to date. */
const COPIES: Record<string, string> = {
	aliases_display: "aliases",
	titles_display: "titles",
	org_display: "organisations",
	religion_display: "religions",
};

const OLD_BOX = /^>[ \t]*\[!infobox[^\n]*(?:\n>[^\n]*)*/gm;
const TITLE = /^>\s*\[!infobox([^\]]*)\][+-]?\s*(?:<font[^>]*>)?\s*(?:Infobox)?\s*(?:<\/font>)?$/;
const LAYOUT = new Set(["", "no-blending", "black", "ws-med"]);
const COPY_BLOCK = /^```meta-bind-js-view[ \t]*\r?\n([\s\S]*?)^```[ \t]*\r?$/gm;
const COPY_CODE =
	/^\{(\w+)\} as (\w+) save to \{(\w+)\} hidden --- const (\w+) = context\.bound\.\2; if \(!Array\.isArray\(\4\) \|\| \4\.length === 0\) return ""; return \4\.join\("<br>"\);$/;

/** Where a note's properties start and end, not counting the `---` lines. */
export function findFrontmatter(text: string): { start: number; end: number } | null {
	const match = text.match(/^(---[ \t]*\r?\n)([\s\S]*?)^---[ \t]*\r?$/m);
	return match?.index === 0 ? { start: match[1].length, end: match[1].length + match[2].length } : null;
}

export function applyEdits(text: string, edits: Edit[]): string {
	let result = "";
	let at = 0;
	for (const { start, end, insert } of edits) {
		result += text.slice(at, start) + insert;
		at = end;
	}
	return result + text.slice(at);
}

/** The edits that turn the changed text back into `text`. */
export function invertEdits(text: string, edits: Edit[]): Edit[] {
	let shift = 0;
	return edits.map(({ start, end, insert }) => {
		const back = { start: start + shift, end: start + shift + insert.length, insert: text.slice(start, end) };
		shift += insert.length - (end - start);
		return back;
	});
}

/** Everything the old box refers to, or the first line that isn't part of a normal box. */
function readBox(
	box: string,
): { fields: string[]; images: string[]; tabs: string[]; marriages: boolean } | { problem: string } {
	const [title, ...lines] = box.split("\n").map((line) => line.trim());
	const layout = title.match(TITLE);
	if (!layout) return { problem: `The box's first line is unusual: ${title}` };
	const extra = layout[1].split("|").flatMap((part) => part.trim().split(/\s+/)).find((word) => !LAYOUT.has(word));
	if (extra) return { problem: `The box uses the layout option "${extra}"` };

	const fields: string[] = [];
	const images: string[] = [];
	const tabs: string[] = [];
	let marriages = false;
	for (const line of lines) {
		const text = line.replace(/^(?:>\s*)+/, "");
		const image = text.match(/^`VIEW\[!\{([^{}]+)\}\]\[text\(renderMarkdown\)\]`$/);
		const option = text.match(/^option\(\d+,\s*([^)]*)\),?$/);
		const row = text.match(/^\|\s*\*\*[^*|]+\*\*\s*\|\s*`VIEW\[([^`]*)\]`\s*\|{1,2}$/);
		// The Lineage plugin's list of marriages.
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

/** Why the new box would lose something the old one shows, if it would. */
function findLoss(fields: string[], design: Design, properties: Record<string, unknown>): string | null {
	const sources = design.sections.flatMap((section) => section.rows).map((row) => row.source);
	const formulas = sources.map((source) => String(source.formula ?? ""));
	const shown = new Set(sources.flatMap((source) => [source.note ? [] : (source.field ?? []), source.or ?? []]).flat(2));
	const inFormula = (name: string) =>
		formulas.some((formula) => new RegExp(`(?<![\\w.-])${name.replace(/[^\w]/g, "\\$&")}(?![\\w.-])`).test(formula));

	for (const field of fields) {
		const [note, other] = field.split("#");
		if (other !== undefined) {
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

/** The `tabs` line for the new block, if the old tabs had names of their own. */
function convertTabs(
	images: string[],
	tabs: string[],
	design: Design,
	properties: Record<string, unknown>,
): { line: string } | { problem: string } {
	const names = new Map(design.images.map(({ field, tab }) => [field, tab || "Standard"]));
	for (const image of images) {
		const alternative = image.match(/^art(\d+)$/);
		if (!names.has(image) && alternative) names.set(image, alternativeName(Number(alternative[1])));
		if (!names.has(image)) return { problem: `The old box shows the image ${image}, but the ${design.name} design doesn't` };
	}
	if (!tabs.length && images.length < 2) return { line: "" };
	if (tabs.length !== images.length) return { problem: "The box has a different number of tabs and images" };
	if (tabs.every((tab, i) => tab === names.get(images[i]))) return { line: "" };

	// New names go by the order the tabs show in, so they only fit if every image shows, in the same order.
	const order = [...names.keys()];
	const real = images.every((image) => {
		const value = properties[image];
		return typeof value === "string" && value !== "" && !isPlaceholder(value);
	});
	if (!real || order.join() !== images.join()) return { problem: `The tabs have names of their own: ${tabs.join(", ")}` };
	return { line: `tabs: [${tabs.map((tab) => JSON.stringify(tab)).join(", ")}]` };
}

/** Works out how to swap a note's old callout for the new block. Changes nothing itself. */
export function convertNote(text: string, properties: Record<string, unknown>, design: Design): Conversion {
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
	// The match stops before the last line's ending, but takes in its "\r".
	const boxEnd = box.index + box[0].replace(/\r$/, "").length;
	const insert = ["```infobox", ...(tabs.line ? [tabs.line] : []), "```"].join(eol);
	const edits: Edit[] = [{ start: box.index, end: boxEnd, insert }];

	for (const [copy, original] of Object.entries(COPIES)) {
		if (!isEmpty(properties[copy]) && isEmpty(properties[original])) {
			return { problem: `${copy} has a value, but ${original} is empty` };
		}
	}

	const frontEnd = findFrontmatter(text)?.end ?? 0;
	for (const copy of Object.keys(COPIES)) {
		// The property's own line, and any indented or list lines that belong to it.
		const line = new RegExp(`^${copy}:[^\\n]*\\n(?:(?:[ \\t]+[^\\n]*|- [^\\n]*)\\n)*`, "m").exec(text.slice(0, frontEnd));
		if (line) edits.push({ start: line.index, end: line.index + line[0].length, insert: "" });
	}

	// Working backwards, so blocks at the end of the note can take the blank lines above them too.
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

/** A short fingerprint, for telling whether a note has changed since it was converted. */
export function fingerprint(text: string): string {
	let a = 0xdeadbeef;
	let b = 0x41c6ce57;
	for (let i = 0; i < text.length; i++) {
		const code = text.charCodeAt(i);
		a = Math.imul(a ^ code, 2654435761);
		b = Math.imul(b ^ code, 1597334677);
	}
	a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
	b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
	return `${text.length}-${(b >>> 0).toString(16)}${(a >>> 0).toString(16)}`;
}
