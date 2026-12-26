import type { App } from "obsidian";
import { findProperty } from "./formula.ts";
import { isEmpty } from "./values.ts";

interface Relative {
	name: string;
	/** Null when their note doesn't exist yet. */
	path: string | null;
	/** Of the marriage, or of the child's birth. */
	year: number | null;
}

/** What the Lineage Family Tree plugin offers other plugins. */
export interface Lineage {
	marriages(path: string): Relative[];
	children(path: string): Relative[];
	onChange(listener: () => void): () => void;
}

export function findLineage(app: App): Lineage | null {
	const { plugins } = app as unknown as { plugins?: { plugins?: Record<string, { api?: Lineage }> } };
	return plugins?.plugins?.["lineage-family-tree"]?.api ?? null;
}

const link = ({ name, path }: Relative) => (path ? `[[${path.replace(/\.md$/, "")}|${name}]]` : `[[${name}]]`);

/**
 * Marriages as "1410 to [[Name]]", oldest first. Lineage also knows those recorded only on the other person's
 * note. Without it, just the note's own are used.
 */
export function listMarriages(lineage: Lineage | null, path: string, own: Record<string, unknown>): string[] {
	const row = (year: number | null, spouse: string) => `${year ?? "?"} to ${spouse}`;
	if (lineage) return lineage.marriages(path).map((spouse) => row(spouse.year, link(spouse)));

	const years = [findProperty(own, "married")].flat();
	return [findProperty(own, "spouse")]
		.flat()
		.map((spouse, i) => ({ spouse, year: isEmpty(years[i]) ? NaN : Number(years[i]) }))
		.filter(({ spouse }) => !isEmpty(spouse))
		.map(({ spouse, year }) => ({ spouse: String(spouse), year: Number.isInteger(year) ? year : null }))
		.sort((a, b) => (a.year ?? Infinity) - (b.year ?? Infinity) || a.spouse.localeCompare(b.spouse))
		.map(({ spouse, year }) => row(year, spouse));
}

/** Oldest first. Only Lineage knows them, as they're recorded on the children's notes. */
export function listChildren(lineage: Lineage | null, path: string): string[] {
	return lineage?.children(path).map(link) ?? [];
}
