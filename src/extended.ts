import { isEmpty } from "./values.ts";

/** What the statblock plugin offers other plugins. */
export interface Bestiary {
	isResolved(): boolean;
	/** With everything it extends filled in. */
	getCreatureFromBestiary(name: string): Record<string, unknown> | null;
	stringifyLinks(text: string): string;
}

/** On the workspace, when a creature changes or all have been read. */
export const BESTIARY_UPDATED = "fantasy-statblocks:bestiary:updated";

export const isExtending = (statblock: unknown): statblock is { extends: unknown } =>
	!!statblock && !(statblock instanceof Error) && !isEmpty((statblock as Record<string, unknown>).extends);

/** The statblock with what it doesn't have itself taken from the creatures it `extends`. The first one named wins. */
export function withExtended(
	statblock: Record<string, unknown>,
	bestiary = (window as { FantasyStatblocks?: Bestiary }).FantasyStatblocks,
): Record<string, unknown> {
	if (!isExtending(statblock) || !bestiary?.isResolved()) return statblock;
	const names = [statblock.extends].flat().map(String).reverse();
	const inherited = Object.assign({}, ...names.map((name) => bestiary.getCreatureFromBestiary(name)));
	// It keeps links in a form of its own.
	const links = (value: unknown): unknown =>
		typeof value === "string" ? bestiary.stringifyLinks(value) : Array.isArray(value) ? value.map(links) : value;
	for (const field of Object.keys(inherited)) inherited[field] = links(inherited[field]);
	return { ...inherited, ...statblock };
}
