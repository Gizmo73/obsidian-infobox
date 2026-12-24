export const isEmpty = (value: unknown): boolean =>
	value == null || value === "" || (Array.isArray(value) && value.every(isEmpty));

/** `[[path|text]]` or `![[path|text]]`, when that is the whole value. */
export function parseLink(value: unknown): { path: string; text: string } | null {
	const match = typeof value === "string" && value.trim().match(/^!?\[\[([^\]|]+)(?:\|([^\]]*))?\]\]$/);
	return match ? { path: match[1].trim(), text: (match[2] ?? "").trim() } : null;
}

export const isPlaceholder = (value: string): boolean =>
	/^placeholder/i.test((parseLink(value)?.path ?? value).split("/").pop() ?? "");

/** The tab name for an alternative image, such as `art1`. */
export const alternativeName = (number: number): string => (number > 1 ? `Alternative ${number}` : "Alternative");
