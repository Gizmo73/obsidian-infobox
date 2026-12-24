import { applyEdits, findFrontmatter, type Conversion, type Edit } from "./convert.ts";

/** `'[[Lord's Alliance]]'`: the apostrophe ends the quotes too early. */
const QUOTED = /^(\s*(?:- +|[\w][\w -]*: +))'([^"\\]*[^'"\\]'[^'"\\][^"\\]*)'\s*$/;
/** `cr-proper:0.25`: there's no space after the colon. */
const NO_SPACE = /^([A-Za-z_][\w -]*):([^\s:/].*)$/;
/** `cr-proper:` with its value alone on the next line. */
const NO_VALUE = /^([A-Za-z_][\w -]*):\s*$/;
const LONE_VALUE = /^[\w.+-]+$/;

/** Fixes the usual slips in properties that can't be read. `parse` throws if they still can't be. */
export function repairProperties(text: string, parse: (yaml: string) => unknown): Conversion {
	const front = findFrontmatter(text);
	if (!front) return { problem: "Its properties have no end" };

	const edits: Edit[] = [];
	const lines = [...text.slice(front.start, front.end).matchAll(/([^\r\n]*)(?:\r?\n|$)/g)];
	for (let i = 0; i < lines.length; i++) {
		const [, line] = lines[i];
		const start = front.start + lines[i].index;
		const quoted = line.match(QUOTED);
		const noSpace = line.match(NO_SPACE);
		const next = lines[i + 1]?.[1].trim() ?? "";
		if (quoted) {
			// Any '' pairs were the correct way to write an apostrophe in single quotes.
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
		return { problem: `Its properties need fixing by hand: ${(error as Error).message.split("\n")[0]}` };
	}
	return { edits };
}

/** Adds a tag to the end of the note's list of tags. */
export function addTag(text: string, tag: string): Conversion {
	const front = findFrontmatter(text);
	const list = front && text.slice(front.start, front.end).match(/^tags:[ \t]*\r?\n((?:[ \t]*- [^\r\n]*(\r?\n))+)/im);
	if (!front || !list) return { problem: "Its tags aren't written as a list, one on each line" };
	const at = front.start + (list.index ?? 0) + list[0].length;
	const indent = (list[1].match(/^[ \t]*/) as RegExpMatchArray)[0];
	return { edits: [{ start: at, end: at, insert: `${indent}- ${tag}${list[2]}` }] };
}
