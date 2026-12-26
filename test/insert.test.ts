import assert from "node:assert/strict";
import { test } from "node:test";
import type { Design } from "../src/designs.ts";
import { placeInfobox } from "../src/insert.ts";
import { withBuiltIn } from "../src/pick.ts";

function after(note: string, design?: string) {
	const { at, text } = placeInfobox(note, design);
	return text === undefined ? null : note.slice(0, at) + text + note.slice(at);
}
const BLOCK = "```infobox\n```\n";

test("the infobox goes to the top, below the properties", () => {
	assert.equal(after("---\ntags: NPC\n---\n\n# Ann\n"), `---\ntags: NPC\n---\n\n${BLOCK}\n# Ann\n`);
	assert.equal(after("---\ntags: NPC\n---\n# Ann\n"), `---\ntags: NPC\n---\n\n${BLOCK}\n# Ann\n`);
	assert.equal(after("---\n---\n"), `---\n---\n\n${BLOCK}`);
	assert.equal(after("---\na: 1\n---"), `---\na: 1\n---\n\n${BLOCK}`);
	assert.equal(after("Text\n---\nmore\n---\n"), `${BLOCK}\nText\n---\nmore\n---\n`);
	assert.equal(after(""), BLOCK);
	assert.equal(after("Hi", "Point of Interest"), "```infobox\ndesign: Point of Interest\n```\n\nHi");
});

test("a note only gets one", () => {
	const note = "---\na: 1\n---\nText\n```infobox\n```\n";
	assert.equal(after(note), null);
	assert.equal(placeInfobox(note).at, note.indexOf("```"));
	assert.equal(after("```infobox\r\n```\r\n"), null);
	assert.notEqual(after("Use `infobox` or\n```infoboxes\n```"), null);
});

test("your designs replace the built-in ones by name or tag", () => {
	const design = (name: string, tag: string, order = 1): Design => ({ name, tag, order, images: [], sections: [] });
	const builtIn = [design("NPC", "NPC", 30), design("Deity", "Deity", 10), design("Player", "Character", 20), design("World", "World", 50)];
	const names = (own: Design[], broken: string[] = []) => withBuiltIn(own, broken, builtIn).map(({ name, order }) => `${name} ${order}`);
	assert.deepEqual(names([]), ["Deity 10", "Player 20", "NPC 30", "World 50"]);
	assert.deepEqual(names([design("npc", "Person", 5), design("Hero", "character", 40)]), ["npc 5", "Deity 10", "Hero 40", "World 50"]);
	assert.deepEqual(names([], ["World"]), ["Deity 10", "Player 20", "NPC 30"]);
});
