const PROPERTIES = /^---[ \t]*\r?\n(?:[\s\S]*?\r?\n)?---[ \t]*(?:\r?\n|$)/;
const BLOCK = /^[ \t]*(?:`{3,}|~{3,})[ \t]*infobox[ \t]*$/m;

/**
 * Where an infobox goes: at the top of the note, below its properties, so the text wraps around it.
 * Without `text` if the note has one already, which starts at `at`.
 */
export function placeInfobox(note: string, design?: string): { at: number; text?: string } {
	const existing = note.replace(/\r/g, " ").search(BLOCK);
	if (existing >= 0) return { at: existing };
	const properties = note.match(PROPERTIES)?.[0] ?? "";
	const rest = note.slice(properties.length);
	const before = !properties ? "" : properties.endsWith("\n") ? "\n" : "\n\n";
	const after = /^[ \t]*(\r?\n|$)/.test(rest) ? "\n" : "\n\n";
	return { at: properties.length, text: `${before}\`\`\`infobox\n${design ? `design: ${design}\n` : ""}\`\`\`${after}` };
}
