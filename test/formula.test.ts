import assert from "node:assert/strict";
import { test } from "node:test";
import { campaignYear, findProperty, parseFormula } from "../src/formula.ts";

const run = (source: string, properties: Record<string, unknown> = {}, year: unknown = 1491) =>
	parseFormula(source)((name, bracketed) =>
		name === "year" && !bracketed ? year : findProperty(properties, name),
	);
const AGE = "(died or year) - born";

test("age", () => {
	assert.equal(run(AGE, { born: 1446 }), 45);
	assert.equal(run(AGE, { born: 1446, died: 1480 }), 34);
	assert.equal(run(AGE, { born: 1446, died: 1480 }, null), 34);
	assert.equal(run(AGE, { born: -374 }), 1865);
	assert.equal(run(AGE, { born: "1446" }), 45);
	assert.equal(run(AGE, { born: 1491 }), 0);
	assert.equal(run(AGE, {}), null);
	assert.equal(run(AGE, { born: "" }), null);
	assert.equal(run(AGE, { born: 1446 }, null), null);
	assert.throws(() => run(AGE, { born: "1352 DR" }), /"1352 DR" isn't a number/);
});

test("sums", () => {
	assert.equal(run("2 + 3 * 4"), 14);
	assert.equal(run("(2 + 3) * 4"), 20);
	assert.equal(run("10 - 3 - 2"), 5);
	assert.equal(run("-2 + 5"), 3);
	assert.equal(run("0.1 + 0.2"), 0.3);
	assert.equal(run("round(7 / 2)"), 4);
	assert.equal(run("round(10 / 3, 2)"), 3.33);
	assert.equal(run("round(1.005, 2)"), 1.01);
	assert.throws(() => run("1 / 0"), /divide by 0/);
});

test("text and lists", () => {
	const due = "[fc-date.day] + ' ' + [fc-date.month]";
	assert.equal(run(due, { "fc-date": { day: 5, month: "Hammer" } }), "5 Hammer");
	assert.equal(run(due, { "fc-date": { day: null, month: "Hammer" } }), null);
	assert.equal(run(due, {}), null);
	assert.equal(run("species + ' (' + gender + ')'", { species: "[[Human]]", gender: "Male" }), "[[Human]] (Male)");
	assert.equal(run("'Known as ' + aliases", { aliases: ["A", "B"] }), "Known as A, B");
	assert.deepEqual(run("titles or aliases", { titles: [], aliases: ["A", null, "B"] }), ["A", "B"]);
	assert.throws(() => run("[fc-date] + 1", { "fc-date": { day: 1 } }), /group of values/);
});

test("if and comparisons", () => {
	const status = 'if(died, "Dead", "Alive")';
	assert.equal(run(status, { died: 1480 }), "Dead");
	assert.equal(run(status, {}), "Alive");
	assert.equal(run(status, { died: 0 }), "Dead");
	assert.equal(run('if(year - born >= 18, "Adult")', { born: 1446 }), "Adult");
	assert.equal(run('if(year - born >= 18, "Adult")', { born: 1480 }), null);
	assert.equal(run('if(year - born >= 18, "Adult")', {}), null);
	assert.equal(run('if(a = 1 or b = 2, "yes", "no")', { a: 5, b: 2 }), "yes");
	assert.equal(run('if(a = 1 or b = 2, "yes", "no")', { a: 5, b: 5 }), "no");
	assert.equal(run('if(DOA = true, "yes", "no")', { DOA: true }), "yes");
	assert.equal(run('"x" + if(died, "y", "")', {}), "x");
});

test("names", () => {
	assert.equal(run("[raised by]", { "raised by": "Wolves" }), "Wolves");
	assert.equal(run("voice", { Voice: "Deep" }), "Deep");
	assert.equal(run("[year]", { year: 5 }), 5);
	assert.equal(run("year", { year: 5 }), 1491);
	assert.equal(run("[a.b]", { "a.b": 1 }), 1);
	assert.equal(run("constructor"), null);
});

test("mistakes", () => {
	for (const bad of ["", "(1 + 2", "1 +", "1 2", "born -", "or 1", "nope(1)", "constructor(1)", "if(1)", "round()", "1 & 2", "'open", "alert('x'); 1", "a.b"]) {
		assert.throws(() => parseFormula(bad), Error, bad);
	}
});

test("campaign year", () => {
	const hub = { currentYear: 1400, "year-LiS": 1491, "year-CoS": null, "year-FH": 2020 };
	assert.equal(campaignYear(["NPC", "LiS"], hub), 1491);
	assert.equal(campaignYear(["npc", "lis"], hub), 1491);
	assert.equal(campaignYear(["NPC"], hub), null);
	assert.equal(campaignYear(["CoS"], hub), null);
	assert.equal(campaignYear(["OS"], hub), null);
	assert.equal(campaignYear(["LiS", "FH"], hub), null);
	assert.equal(campaignYear(["LiS"], {}), null);
});
