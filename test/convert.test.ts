import assert from "node:assert/strict";
import { test } from "node:test";
import { applyEdits, convertNote, fingerprint, invertEdits } from "../src/convert.ts";
import type { Design } from "../src/designs.ts";

const row = (label: string, source: object) => ({ label, source });
const design: Design = {
	name: "NPC",
	order: 1,
	tag: "NPC",
	images: [{ field: "art", tab: "Standard" }, { field: "art1", tab: "Alternative" }],
	sections: [{
		title: "Bio",
		closed: false,
		rows: [
			row("Gender", { field: "gender" }),
			row("Aliases", { field: "aliases" }),
			row("Age", { formula: "(died or year) - born" }),
			row("Type", { statblock: "type", or: "type" }),
			row("Arrival", { note: "Travel", field: "time" }),
		],
	}],
};
const tabs = (one = "Standard", two = "Alternative") =>
	`> \`\`\`meta-bind\n> INPUT[select(\n> option(1, ${one}),\n> option(2, ${two}),\n> class(tabbed)\n> )]\n> \`\`\`\n>\n>> [!tabbed-box]\n>> \`VIEW[!{art}][text(renderMarkdown)]\`\n>> \n> >\`VIEW[!{art1}][text(renderMarkdown)]\`\n`;
const box = (rows: string, inner = tabs(), title = "> [!infobox | no-blending black] Infobox") =>
	`${title}\n> \n${inner}> # Bio\n> |  |  |\n> |---|---|\n${rows}`;
const GENDER = "> | **Gender** | `VIEW[{gender}]` |\n";
const ALIASES = "> | **Aliases** | `VIEW[{aliases_display}][text(renderMarkdown)]` ||\n";
const AGE = "> | **Age** | `VIEW[{born}? (({died} ? {died} : {Hub#currentYear}) - {born}): null][:age]` |\n";
const COPY = "```meta-bind-js-view\n{aliases} as env\nsave to {aliases_display}\nhidden\n---\nconst arr = context.bound.env;\nif (!Array.isArray(arr) || arr.length === 0) return \"\";\n\nreturn arr.join(\"<br>\");\n```\n";

const convert = (text: string, properties = {}) => {
	const result = convertNote(text, properties, design);
	if ("problem" in result) return result.problem;
	const after = applyEdits(text, result.edits);
	assert.equal(applyEdits(after, invertEdits(text, result.edits)), text);
	return after;
};

test("swaps the box and removes the copies", () => {
	const text = `---\ntags: NPC\naliases_display: A<br>B\ngender: Male\n---\n\n${box(GENDER + ALIASES + AGE)}\n# Title\n\nText\n\n${COPY}\n${COPY.replaceAll("aliases", "titles")}\n`;
	const wanted = "---\ntags: NPC\ngender: Male\n---\n\n```infobox\n```\n\n# Title\n\nText\n";
	const properties = { aliases: ["A", "B"], aliases_display: "A<br>B" };
	assert.equal(convert(text, properties), wanted);
	assert.equal(convert(text.replaceAll("\n", "\r\n"), properties), wanted.replaceAll("\n", "\r\n"));
});

test("keeps what's around a copy block", () => {
	assert.equal(convert(`${box(GENDER)}\nA\n\n${COPY}\nB\n`), "```infobox\n```\n\nA\n\nB\n");
	assert.equal(convert(`${box(GENDER)}# Heading\n`), "```infobox\n```\n# Heading\n");
	assert.equal(convert(box(GENDER).trimEnd()), "```infobox\n```");
	const own = "```meta-bind-js-view\n{statblock} as stat\n---\nreturn 1;\n```\n";
	assert.equal(convert(`${box(GENDER)}\n${own}`), `\`\`\`infobox\n\`\`\`\n\n${own}`);
});

test("removes copies written over several lines", () => {
	const text = `---\naliases_display: |-\n  A\n  B\norg_display:\n- x\ngender: M\n---\n${box(GENDER)}`;
	assert.equal(convert(text), "---\ngender: M\n---\n```infobox\n```\n");
});

test("tabs", () => {
	const real = { art: "[[A.png]]", art1: "[[B.png]]" };
	assert.equal(convert(box(GENDER, tabs("Standard", "Disguise")), real), '```infobox\ntabs: ["Standard", "Disguise"]\n```\n');
	assert.match(convert(box(GENDER, tabs("Standard", "Disguise")), { ...real, art1: "[[PlaceholderX.png]]" }), /names of their own/);
	assert.match(convert(box(GENDER, tabs().replace("{art1}", "{map}")), real), /image map/);
	assert.equal(convert(box(GENDER, "> `VIEW[!{art}][text(renderMarkdown)]`\n")), "```infobox\n```\n");
});

test("leaves unusual notes alone", () => {
	assert.match(convert(box("> | **Size** | `VIEW[{size}]` |\n"), { size: "Big" }), /shows size/);
	assert.equal(convert(box("> | **Size** | `VIEW[{size}]` |\n"), { size: "" }), "```infobox\n```\n");
	assert.match(convert(box("> | **Time** | `VIEW[{Other#time}]` |\n")), /time from Other/);
	assert.equal(convert(box("> | **Time** | `VIEW[{Travel#time}]` |\n")), "```infobox\n```\n");
	assert.match(convert(box("> | **Gender** | Male |\n")), /line of its own/);
	assert.match(convert(box(`${GENDER}> My own words\n`)), /line of its own/);
	assert.match(convert(box(GENDER, "", "> [!infobox | left] Infobox")), /"left"/);
	assert.match(convert(box(GENDER, "", "> [!infobox] Notes on Bob")), /first line/);
	assert.match(convert(`${box(GENDER)}\n${box(GENDER)}`), /more than one/);
	assert.match(convert(`${box(GENDER)}\n\`\`\`infobox\n\`\`\`\n`), /already/);
	assert.match(convert(`${box(GENDER)}\n\`VIEW[{org_display}]\`\n`), /else in the note uses org_display/);
	assert.match(convert(box(ALIASES), { aliases: [], aliases_display: "A" }), /aliases is empty/);
	assert.match(convert("Nothing\n"), /no old box/);
});

test("marriages from Lineage", () => {
	const text = box("> | **Married** | `lineage-married` |\n");
	assert.match(convert(text), /shows marriages/);
	const married = { ...design, sections: [{ title: "Family", closed: true, rows: [row("Married", { lineage: "marriages" })] }] };
	assert.ok("edits" in convertNote(text, {}, married));
});

test("fingerprints", () => {
	assert.equal(fingerprint("abc"), fingerprint("abc"));
	assert.notEqual(fingerprint("abc"), fingerprint("abd"));
	assert.notEqual(fingerprint("ab"), fingerprint("ba"));
});
