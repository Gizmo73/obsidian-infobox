import { parseYaml } from "obsidian";

const BLOCK = /^[ \t]*(`{3,}|~{3,})[ \t]*statblock[ \t]*\r?\n([\s\S]*?)^[ \t]*\1[ \t]*\r?$/m;

/** The values in a note's first `statblock` code block. `null` if it has none, or an error if it can't be read. */
export function findStatblock(text: string): Record<string, unknown> | Error | null {
	const block = text.match(BLOCK);
	if (!block) return null;
	try {
		const values: unknown = parseYaml(block[2]);
		if (values == null) return null;
		if (typeof values === "object" && !Array.isArray(values)) return values as Record<string, unknown>;
	} catch {
		// Falls through to the same message.
	}
	return new Error("Can't read the statblock");
}
