import assert from "node:assert/strict";
import { test } from "node:test";
import { applyEdits, invertEdits } from "../src/convert.ts";
import { addTag, repairProperties } from "../src/repair.ts";

const ok = () => ({});
function after(text: string, result: ReturnType<typeof addTag>) {
	if ("problem" in result) return result.problem;
	const changed = applyEdits(text, result.edits);
	assert.equal(applyEdits(changed, invertEdits(text, result.edits)), text);
	return changed;
}
const repair = (text: string, parse: (yaml: string) => unknown = ok) => after(text, repairProperties(text, parse));

test("fixes the three slips, and nothing else", () => {
	const text = "---\ntags:\n  - NPC\norganisations:\n- '[[Lord's Alliance]]'\n- '[[Zhentarim]]'\nhome: '[[Sorra's Supplies]]'\nok: 'It''s'\ncr-proper:0.25\nempty:\nother:\n0\nlink: https://a.b\n---\nBody:1\n'It's'\n";
	const wanted = "---\ntags:\n  - NPC\norganisations:\n- \"[[Lord's Alliance]]\"\n- '[[Zhentarim]]'\nhome: \"[[Sorra's Supplies]]\"\nok: 'It''s'\ncr-proper: 0.25\nempty:\nother: 0\nlink: https://a.b\n---\nBody:1\n'It's'\n";
	assert.equal(repair(text), wanted);
	assert.equal(repair(text.replaceAll("\n", "\r\n")), wanted.replaceAll("\n", "\r\n"));
});

test("leaves properties it can't fix", () => {
	const fail = () => { throw new Error("bad line 3\nmore"); };
	assert.match(repair("---\na: [\n---\n", fail), /by hand: bad line 3$/);
	assert.match(repair("---\nwords\n---\n", () => "words"), /by hand/);
	assert.match(repair("---\na: 1\n"), /no end/);
});

test("adds a tag", () => {
	assert.equal(after("---\ntags:\n  - NPC\n  - Town\na: 1\n---\n", addTag("---\ntags:\n  - NPC\n  - Town\na: 1\n---\n", "LiS")), "---\ntags:\n  - NPC\n  - Town\n  - LiS\na: 1\n---\n");
	const crlf = "---\r\na: 1\r\ntags:\r\n- NPC\r\n---\r\n";
	assert.equal(after(crlf, addTag(crlf, "LiS")), "---\r\na: 1\r\ntags:\r\n- NPC\r\n- LiS\r\n---\r\n");
	assert.match(after("---\ntags: NPC\n---\n", addTag("---\ntags: NPC\n---\n", "LiS")), /list/);
	assert.match(after("tags:\n- NPC\n", addTag("tags:\n- NPC\n", "LiS")), /list/);
});
