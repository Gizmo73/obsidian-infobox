import assert from "node:assert/strict";
import { test } from "node:test";
import { listChildren, listMarriages, type Lineage } from "../src/lineage.ts";

const lineage: Lineage = {
	marriages: () => [
		{ name: "Ann", path: "People/Ann.md", year: 1400 },
		{ name: "Gone", path: null, year: null },
	],
	children: () => [{ name: "Bo", path: "People/Bo.md", year: 1402 }],
	onChange: () => () => {},
};

test("marriages and children come from Lineage as links", () => {
	assert.deepEqual(listMarriages(lineage, "A.md", {}), ["1400 to [[People/Ann|Ann]]", "? to [[Gone]]"]);
	assert.deepEqual(listChildren(lineage, "A.md"), ["[[People/Bo|Bo]]"]);
});

test("without Lineage, the note's own marriages are used", () => {
	const own = { Spouse: ["[[C]]", "", "[[B]]"], married: ["?", null, 1400] };
	assert.deepEqual(listMarriages(null, "A.md", own), ["1400 to [[B]]", "? to [[C]]"]);
	assert.deepEqual(listMarriages(null, "A.md", {}), []);
	assert.deepEqual(listChildren(null, "A.md"), []);
});
