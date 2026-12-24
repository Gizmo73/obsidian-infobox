import { normalizePath, TFile, type App, type CachedMetadata } from "obsidian";
import { applyEdits, fingerprint, invertEdits, type Edit } from "./convert";

export interface Ready {
	file: TFile;
	text: string;
	edits: Edit[];
}

export interface Group {
	ready: Ready[];
	/** Notes left alone, and why. */
	unsure: { file: TFile; reason: string }[];
}

/** A saved run. `before` and `after` are fingerprints, and `edits` turn the changed text back. */
interface Saved {
	type: string;
	undone?: boolean;
	notes: { path: string; before: string; after: string; edits: Edit[] }[];
}

export interface Result {
	done: number;
	skipped: string[];
}

export type Progress = (done: number, total: number) => void;

/** Lets the window redraw, so a long job doesn't look frozen. */
const pause = () => new Promise((resolve) => window.setTimeout(resolve, 0));

/** Goes through the vault's notes, reading only those that `wanted` lets through. */
export async function eachNote(
	app: App,
	designFolder: string,
	wanted: (cache: CachedMetadata | null) => boolean,
	progress: Progress,
	visit: (file: TFile, text: string, cache: CachedMetadata | null) => void,
): Promise<void> {
	const files = app.vault
		.getMarkdownFiles()
		.filter((file) => !file.path.startsWith(`${designFolder}/`) && wanted(app.metadataCache.getFileCache(file)));
	for (const [i, file] of files.entries()) {
		if (i % 100 === 0) {
			progress(i, files.length);
			await pause();
		}
		visit(file, await app.vault.cachedRead(file), app.metadataCache.getFileCache(file));
	}
}

/** Changes many notes, and undoes it. What's needed to undo one is saved before any note changes. */
export class Converter {
	constructor(
		private app: App,
		private folder: string,
	) {}

	async run(type: string, notes: Ready[], progress: Progress): Promise<Result> {
		const saved: Saved = {
			type,
			notes: notes.map(({ file, text, edits }) => ({
				path: file.path,
				before: fingerprint(text),
				after: fingerprint(applyEdits(text, edits)),
				edits: invertEdits(text, edits),
			})),
		};
		const { adapter } = this.app.vault;
		if (!(await adapter.exists(this.folder))) await adapter.mkdir(this.folder);
		const name = new Date().toISOString().replace(/[:.]/g, "-");
		await adapter.write(normalizePath(`${this.folder}/${name}.json`), JSON.stringify(saved));

		return this.change(
			notes.map(({ file, text, edits }) => ({
				path: file.path,
				change: (current) => (current === text ? applyEdits(current, edits) : null),
			})),
			progress,
		);
	}

	/** The latest run that hasn't been undone. */
	async last(): Promise<{ path: string; saved: Saved } | null> {
		const { adapter } = this.app.vault;
		if (!(await adapter.exists(this.folder))) return null;
		const files = (await adapter.list(this.folder)).files.filter((path) => path.endsWith(".json")).sort();
		for (const path of files.reverse()) {
			try {
				const saved = JSON.parse(await adapter.read(path)) as Saved;
				if (!saved.undone) return { path, saved };
			} catch (error) {
				console.error(`Campaign Infobox: couldn't read ${path}`, error);
			}
		}
		return null;
	}

	async undo(path: string, saved: Saved, progress: Progress): Promise<Result> {
		const result = await this.change(
			saved.notes.map(({ path, before, after, edits }) => ({
				path,
				change: (current) => {
					const now = fingerprint(current);
					if (now === before) return current;
					return now === after ? applyEdits(current, edits) : null;
				},
			})),
			progress,
		);
		// The file is kept, as notes edited since still need it if they're ever put back by hand.
		await this.app.vault.adapter.write(path, JSON.stringify({ ...saved, undone: true }));
		return result;
	}

	/** `change` gives a note's new text, or null to leave it alone because it isn't as expected. */
	private async change(
		notes: { path: string; change: (current: string) => string | null }[],
		progress: Progress,
	): Promise<Result> {
		const result: Result = { done: 0, skipped: [] };
		for (const [i, { path, change }] of notes.entries()) {
			if (i % 10 === 0) {
				progress(i, notes.length);
				await pause();
			}
			const file = this.app.vault.getAbstractFileByPath(path);
			let changed = false;
			try {
				if (file instanceof TFile) {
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
}
