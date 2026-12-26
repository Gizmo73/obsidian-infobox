import type { Design } from "./designs";

/**
 * The designs to use: your own, and each built-in one that yours don't replace. One of yours replaces the
 * built-in one with its name, also when it can't be read (`broken`), or with its tag.
 */
export function withBuiltIn(own: Design[], broken: string[], builtIn: Design[]): Design[] {
	const names = new Set([...own.map((design) => design.name), ...broken].map((name) => name.toLowerCase()));
	const tags = new Set(own.map((design) => design.tag.toLowerCase()));
	const rest = builtIn.filter(({ name, tag }) => !names.has(name.toLowerCase()) && !tags.has(tag.toLowerCase()));
	return [...own, ...rest].sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
}
