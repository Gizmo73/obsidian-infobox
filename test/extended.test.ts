import assert from "node:assert/strict";
import { test } from "node:test";
import { withExtended, type Bestiary } from "../src/extended.ts";

const creatures: Record<string, Record<string, unknown>> = {
	Goblin: { name: "Goblin", type: "<L>Humanoid", cr: "1/4", environment: ["<L>Forest", "Hill"] },
	Mage: { name: "Mage", type: "Any", role: "Artillery" },
};
const bestiary = (resolved = true): Bestiary => ({
	isResolved: () => resolved,
	getCreatureFromBestiary: (name) => creatures[name] ?? null,
	stringifyLinks: (text) => text.replace("<L>", ""),
});

test("a statblock takes what it doesn't have from the creature it extends", () => {
	assert.deepEqual(withExtended({ name: "Hexer", extends: "Goblin", cr: 1 }, bestiary()), {
		name: "Hexer", extends: "Goblin", cr: 1, type: "Humanoid", environment: ["Forest", "Hill"],
	});
});

test("of several, the first one named wins", () => {
	const both = withExtended({ extends: ["Goblin", "Mage"] }, bestiary());
	assert.deepEqual([both.type, both.role], ["Humanoid", "Artillery"]);
});

test("without anything to take from, it stays as it is", () => {
	const hexer = { name: "Hexer", extends: "Goblin" };
	assert.equal(withExtended(hexer, bestiary(false)), hexer);
	assert.deepEqual(withExtended({ extends: "Nobody" }, bestiary()), { extends: "Nobody" });
	const plain = { name: "Ann" };
	assert.equal(withExtended(plain, bestiary()), plain);
});
