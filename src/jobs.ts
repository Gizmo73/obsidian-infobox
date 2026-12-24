import { parseFrontMatterTags, parseYaml, type App } from "obsidian";
import { convertNote, findFrontmatter } from "./convert";
import { eachNote, type Group, type Progress } from "./converter";
import { matchDesign, type Design } from "./designs";
import { addTag, repairProperties } from "./repair";

/** Something the plugin can do to many notes at once, with a preview first. */
export interface Job {
	title: string;
	intro: string;
	/** Shown when there's nothing to do. */
	nothing: string;
	/** The word on the button, and in the message afterwards. */
	verb: [string, string];
	/** How the undo button describes it. */
	describe(group: string): string;
	needsDesigns?: boolean;
	choice?: { name: string; options: string[]; value: string };
	/** Finds the notes, grouped by type. Changes nothing. */
	find(progress: Progress): Promise<Map<string, Group>>;
}

const NO_DESIGN = "No matching design";

function groupOf(groups: Map<string, Group>, name: string): Group {
	const group = groups.get(name) ?? { ready: [], unsure: [] };
	groups.set(name, group);
	return group;
}

/** In the order the designs are in, with anything else last. */
function sorted(groups: Map<string, Group>, designs: Design[]): Map<string, Group> {
	const place = (name: string) => (designs.findIndex((design) => design.name === name) + 1 || Infinity);
	return new Map([...groups].sort(([a], [b]) => (place(a) === place(b) ? 0 : place(a) - place(b))));
}

export function convertJob(app: App, designs: Design[], designFolder: string): Job {
	return {
		title: "Convert old infoboxes",
		intro: "Swaps the old callout for the new infobox block, and removes the hidden blocks and copied properties it needed.",
		nothing: "There are no old infoboxes left.",
		verb: ["Convert", "Converted"],
		describe: (group) => `Converted boxes, ${group}`,
		needsDesigns: true,
		async find(progress) {
			const groups = new Map<string, Group>();
			const mayHaveBox = (cache: ReturnType<App["metadataCache"]["getFileCache"]>) =>
				!cache || !!cache.sections?.some((section) => section.type === "callout");
			await eachNote(app, designFolder, mayHaveBox, progress, (file, text, cache) => {
				if (!/^>[ \t]*\[!infobox/m.test(text)) return;
				const properties = cache?.frontmatter;
				const design = properties && matchDesign(designs, properties);
				const group = groupOf(groups, design?.name ?? NO_DESIGN);
				if (!design) {
					const broken = !properties && /^---\r?\n(?!---)/.test(text);
					group.unsure.push({ file, reason: broken ? "Obsidian can't read its properties" : "No design matches its tags" });
					return;
				}
				const result = convertNote(text, properties, design);
				if ("problem" in result) group.unsure.push({ file, reason: result.problem });
				else group.ready.push({ file, text, edits: result.edits });
			});
			return sorted(groups, designs);
		},
	};
}

export function repairJob(app: App, designFolder: string): Job {
	return {
		title: "Fix broken properties",
		intro: "Finds notes whose properties Obsidian can't read, and fixes common slips: an apostrophe inside single quotes, no space after a colon, or a value on the line below its name.",
		nothing: "Obsidian can read the properties of every note.",
		verb: ["Fix", "Fixed"],
		describe: () => "Fixed properties",
		async find(progress) {
			const groups = new Map<string, Group>();
			await eachNote(app, designFolder, (cache) => !cache?.frontmatter, progress, (file, text) => {
				const front = findFrontmatter(text);
				if (!front) return;
				try {
					parseYaml(text.slice(front.start, front.end));
					return;
				} catch {
					// This is one of the notes to fix.
				}
				const group = groupOf(groups, "Broken properties");
				const result = repairProperties(text, parseYaml);
				if ("problem" in result) group.unsure.push({ file, reason: result.problem });
				else group.ready.push({ file, text, edits: result.edits });
			});
			return groups;
		},
	};
}

/** The folder set in Obsidian's own Templates plugin, or in Templater. */
function templateFolders(app: App): string[] {
	const { internalPlugins, plugins } = app as unknown as {
		internalPlugins?: { getPluginById?(id: string): { instance?: { options?: { folder?: string } } } | null };
		plugins?: { plugins?: Record<string, { settings?: { templates_folder?: string } }> };
	};
	return [
		internalPlugins?.getPluginById?.("templates")?.instance?.options?.folder,
		plugins?.plugins?.["templater-obsidian"]?.settings?.templates_folder,
	].flatMap((folder) => (folder && folder !== "/" ? [`${folder.replace(/\/$/, "")}/`] : []));
}

export function tagJob(app: App, designs: Design[], designFolder: string, campaigns: string[]): Job {
	const choice = { name: "Tag to add", options: campaigns, value: campaigns[0] ?? "" };
	// The tag decides which campaign's year an age uses, so only notes that show an age need one.
	const dated = designs.filter((design) =>
		design.sections.some(({ rows }) => rows.some(({ source }) => /\byear\b/i.test(String(source.formula ?? "")))),
	);
	return {
		title: "Add missing campaign tags",
		intro: "Finds notes that can show an age but have no campaign tag, and adds the one you choose. Notes with broken properties aren't included, so fix those first.",
		nothing: "Every note that can show an age has a campaign tag.",
		verb: ["Tag", "Tagged"],
		describe: (group) => `Added the ${choice.value} tag, ${group}`,
		needsDesigns: true,
		choice,
		async find(progress) {
			const groups = new Map<string, Group>();
			if (!campaigns.length) return groups;
			const templates = templateFolders(app);
			const known = new Set(campaigns.map((tag) => tag.toLowerCase()));
			await eachNote(app, designFolder, (cache) => !!cache?.frontmatter, progress, (file, text, cache) => {
				const properties = cache?.frontmatter ?? {};
				const design = matchDesign(designs, properties);
				if (!design || !dated.includes(design)) return;
				const tags = parseFrontMatterTags(properties) ?? [];
				if (tags.some((tag) => known.has(tag.slice(1).split("/")[0].toLowerCase()))) return;
				const group = groupOf(groups, design.name);
				if (templates.some((folder) => file.path.startsWith(folder))) {
					group.unsure.push({ file, reason: "It's a template, so every new note would get the tag" });
					return;
				}
				const result = addTag(text, choice.value);
				if ("problem" in result) group.unsure.push({ file, reason: result.problem });
				else group.ready.push({ file, text, edits: result.edits });
			});
			return sorted(groups, designs);
		},
	};
}
