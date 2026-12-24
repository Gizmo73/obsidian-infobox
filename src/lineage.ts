import type { App } from "obsidian";
import { findProperty } from "./formula";
import { isEmpty } from "./values";

/** The parts of the Lineage Family Tree plugin used here. */
interface LineageIndex {
	ensureBuilt(): void;
	subscribe(listener: () => void): () => void;
	store: {
		spouses(id: string): string[];
		info(id: string): { name: string; path: string | null };
		marriedYear(id: string, spouse: string): number | null;
	};
}

export function findLineage(app: App): LineageIndex | null {
	const { plugins } = app as unknown as { plugins?: { plugins?: Record<string, { index?: LineageIndex }> } };
	return plugins?.plugins?.["lineage-family-tree"]?.index ?? null;
}

/**
 * Marriages as "1410 to [[Name]]", oldest first, as Lineage's own list shows them.
 * Lineage also knows marriages recorded only on the other person's note. Without it, just the note's own are used.
 */
export function listMarriages(index: LineageIndex | null, path: string, own: Record<string, unknown>): string[] {
	const marriages: { year: number | null; name: string; link: string }[] = [];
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
	return marriages
		.sort((a, b) => (a.year ?? Infinity) - (b.year ?? Infinity) || a.name.localeCompare(b.name))
		.map(({ year, link }) => `${year ?? "?"} to ${link}`);
}
