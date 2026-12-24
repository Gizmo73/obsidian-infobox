/** Small formulas for calculated rows, such as `(died or year) - born`. They can't run code. */

export type Value = number | string | boolean | null | unknown[];

/** Looks up a name. `bracketed` names always mean a property, so `[year]` skips the built-in `year`. */
export type Lookup = (name: string, bracketed: boolean) => unknown;

export type Formula = (lookup: Lookup) => Value;

interface Token {
	kind: "number" | "text" | "name" | "property" | "symbol" | "end";
	text: string;
}

const TOKEN = /\s*(?:(\d+(?:\.\d+)?)|"([^"]*)"|'([^']*)'|\[([^\]]+)\]|([\p{L}_][\p{L}\p{N}_]*)|(<=|>=|!=|==|[-+*/()<>=,]))/uy;

function tokenise(source: string): Token[] {
	const tokens: Token[] = [];
	const text = source.trimEnd();
	TOKEN.lastIndex = 0;
	while (TOKEN.lastIndex < text.length) {
		const start = TOKEN.lastIndex;
		const match = TOKEN.exec(text);
		if (!match) throw new Error(`Can't read "${text.slice(start).trim()}"`);
		const [, number, double, single, property, name, symbol] = match;
		if (number !== undefined) tokens.push({ kind: "number", text: number });
		else if (double !== undefined || single !== undefined) tokens.push({ kind: "text", text: double ?? single });
		else if (property !== undefined) tokens.push({ kind: "property", text: property.trim() });
		else if (name !== undefined) tokens.push({ kind: "name", text: name });
		else tokens.push({ kind: "symbol", text: symbol });
	}
	tokens.push({ kind: "end", text: "the end" });
	return tokens;
}

/** An empty property is `null`. Text written in the formula is kept as it is, even when it's `""`. */
function clean(value: unknown): Value {
	if (value == null || value === "") return null;
	if (Array.isArray(value)) {
		const filled = value.filter((item) => item != null && item !== "");
		return filled.length ? filled : null;
	}
	if (typeof value === "number" || typeof value === "string" || typeof value === "boolean") return value;
	throw new Error("That property holds a group of values");
}

/** Filled in, and not false. Zero counts as filled in. */
const holds = (value: Value) => value !== null && value !== false && value !== "";

const asText = (value: Value) => (Array.isArray(value) ? value.join(", ") : String(value));

function asNumber(value: Value): number | null {
	if (typeof value === "number") return value;
	return typeof value === "string" && value.trim() !== "" && Number.isFinite(Number(value)) ? Number(value) : null;
}

function needNumber(value: Value): number {
	const number = asNumber(value);
	if (number === null) throw new Error(`"${asText(value)}" isn't a number`);
	return number;
}

/** Hides the tiny errors in sums such as 0.1 + 0.2. */
const tidy = (number: number) => Number(number.toFixed(10));

function calculate(symbol: string, a: Value, b: Value): Value {
	if (a === null || b === null) return null;
	if (symbol === "+") {
		const [x, y] = [asNumber(a), asNumber(b)];
		return x !== null && y !== null ? tidy(x + y) : asText(a) + asText(b);
	}
	const [x, y] = [needNumber(a), needNumber(b)];
	if (symbol === "-") return tidy(x - y);
	if (symbol === "*") return tidy(x * y);
	if (y === 0) throw new Error("Can't divide by 0");
	return tidy(x / y);
}

function compare(symbol: string, a: Value, b: Value): Value {
	const numbers = a !== null && b !== null && asNumber(a) !== null && asNumber(b) !== null;
	const x = numbers ? needNumber(a) : a === null ? null : asText(a);
	const y = numbers ? needNumber(b) : b === null ? null : asText(b);
	if (symbol === "=" || symbol === "==") return x === y;
	if (symbol === "!=") return x !== y;
	if (x === null || y === null) return null;
	if (symbol === "<") return x < y;
	if (symbol === "<=") return x <= y;
	if (symbol === ">") return x > y;
	return x >= y;
}

const FUNCTIONS: Record<string, { min: number; max: number; build: (args: Formula[]) => Formula }> = {
	if: {
		min: 2,
		max: 3,
		build:
			([test, yes, no]) =>
			(lookup) =>
				holds(test(lookup)) ? yes(lookup) : no ? no(lookup) : null,
	},
	round: {
		min: 1,
		max: 2,
		build:
			([value, places]) =>
			(lookup) => {
				const number = value(lookup);
				const digits = places ? places(lookup) : 0;
				if (number === null || digits === null) return null;
				const scale = 10 ** needNumber(digits);
				return tidy(Math.round(tidy(needNumber(number) * scale)) / scale);
			},
	},
};

/** Turns a formula into a function. Throws an error with a readable message if it's written wrongly. */
export function parseFormula(source: string): Formula {
	const tokens = tokenise(source);
	let at = 0;

	const takeSymbol = (...symbols: string[]): string | null => {
		const token = tokens[at];
		if (token.kind !== "symbol" || !symbols.includes(token.text)) return null;
		at++;
		return token.text;
	};
	const needSymbol = (symbol: string) => {
		if (!takeSymbol(symbol)) throw new Error(`Expected "${symbol}" but found ${describe(tokens[at])}`);
	};
	const describe = (token: Token) => (token.kind === "end" ? "the end" : `"${token.text}"`);

	/** Reads `next op next op ...`, working from left to right. */
	const chain = (next: () => Formula, symbols: string[], apply: (s: string, a: Value, b: Value) => Value) => () => {
		let left = next();
		for (let symbol = takeSymbol(...symbols); symbol; symbol = takeSymbol(...symbols)) {
			const [a, b, op] = [left, next(), symbol];
			left = (lookup) => apply(op, a(lookup), b(lookup));
		}
		return left;
	};

	const single = (): Formula => {
		if (takeSymbol("-")) {
			const value = single();
			return (lookup) => calculate("-", 0, value(lookup));
		}
		if (takeSymbol("(")) {
			const inside = either();
			needSymbol(")");
			return inside;
		}
		const token = tokens[at++];
		if (token.kind === "number") return () => Number(token.text);
		if (token.kind === "text") return () => token.text;
		if (token.kind === "property") return (lookup) => clean(lookup(token.text, true));
		if (token.kind === "name" && token.text.toLowerCase() !== "or") {
			const name = token.text;
			if (takeSymbol("(")) return call(name);
			if (name === "true" || name === "false") return () => name === "true";
			return (lookup) => clean(lookup(name, false));
		}
		throw new Error(`Didn't expect ${describe(token)}`);
	};
	const call = (name: string): Formula => {
		const known = Object.prototype.hasOwnProperty.call(FUNCTIONS, name.toLowerCase());
		if (!known) throw new Error(`There's no function called "${name}"`);
		const { min, max, build } = FUNCTIONS[name.toLowerCase()];
		const args = [either()];
		while (takeSymbol(",")) args.push(either());
		needSymbol(")");
		if (args.length < min || args.length > max) throw new Error(`${name}() needs ${min} or ${max} values`);
		return build(args);
	};
	const times = chain(single, ["*", "/"], calculate);
	const plus = chain(times, ["+", "-"], calculate);
	const comparison = chain(plus, ["=", "==", "!=", "<", "<=", ">", ">="], compare);
	const either = (): Formula => {
		const options = [comparison()];
		while (tokens[at].kind === "name" && tokens[at].text.toLowerCase() === "or") {
			at++;
			options.push(comparison());
		}
		if (options.length === 1) return options[0];
		return (lookup) => {
			let value: Value = null;
			for (const option of options) {
				value = option(lookup);
				if (holds(value)) break;
			}
			return value;
		};
	};

	const formula = either();
	if (tokens[at].kind !== "end") throw new Error(`Didn't expect ${describe(tokens[at])}`);
	return formula;
}

/** Finds a property by name, ignoring case if need be. `fc-date.day` looks inside `fc-date`. */
export function findProperty(properties: Record<string, unknown>, name: string): unknown {
	const own = (object: Record<string, unknown>, key: string): string | undefined =>
		Object.prototype.hasOwnProperty.call(object, key)
			? key
			: Object.keys(object).find((other) => other.toLowerCase() === key.toLowerCase());
	const whole = own(properties, name);
	if (whole !== undefined) return properties[whole];

	let value: unknown = properties;
	for (const part of name.split(".")) {
		if (!value || typeof value !== "object" || Array.isArray(value)) return null;
		const key = own(value as Record<string, unknown>, part);
		if (key === undefined) return null;
		value = (value as Record<string, unknown>)[key];
	}
	return value;
}

/**
 * The year of the note's own campaign: the hub's `year-LiS` for a note tagged `LiS`.
 * Empty when no tag has a year, or when two do and they differ, as no age is better than a wrong one.
 */
export function campaignYear(tags: string[], hub: Record<string, unknown>): unknown {
	const years = tags
		.map((tag) => findProperty(hub, `year-${tag}`))
		.filter((year) => year != null && year !== "");
	return new Set(years.map(String)).size === 1 ? years[0] : null;
}
