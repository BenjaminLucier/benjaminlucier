/** A pause this long after the last key starts a new type-ahead search, as native menus do. */
export const TYPEAHEAD_RESET_MS = 500;

/** What has been typed so far, and when the last key came. */
export interface TypeAhead {
	query: string;
	at: number;
}

/**
 * Whether a key press feeds type-ahead: a single printable character with no command modifier.
 * Space only counts mid-query ("New f"), since on its own it activates the focused item.
 */
export function isTypeAheadKey(
	key: string,
	modifiers: { ctrlKey: boolean; metaKey: boolean; altKey: boolean },
	pending: TypeAhead | undefined,
	now: number,
): boolean {
	if (
		key.length !== 1 ||
		modifiers.ctrlKey ||
		modifiers.metaKey ||
		modifiers.altKey
	)
		return false;
	if (key !== " ") return true;
	return (
		pending !== undefined &&
		pending.query !== "" &&
		now - pending.at <= TYPEAHEAD_RESET_MS
	);
}

/** Adds `key` to the query, or starts a new one after a pause. Case-insensitive. */
export function typeAhead(
	pending: TypeAhead | undefined,
	key: string,
	now: number,
): TypeAhead {
	const fresh = !pending || now - pending.at > TYPEAHEAD_RESET_MS;
	return { query: (fresh ? "" : pending.query) + key.toLowerCase(), at: now };
}

/**
 * The index type-ahead moves to, or -1 for no match. A one-letter query (or the same letter
 * pressed again and again) moves to the next label starting with it after `current`, wrapping, so
 * repeating a letter cycles through its items; a longer query keeps the current item while it
 * still matches, then searches onward.
 */
export function typeAheadMatch(
	labels: readonly string[],
	current: number,
	query: string,
): number {
	const count = labels.length;
	if (query === "" || count === 0) return -1;
	const q = query.toLowerCase();
	const cycling = [...q].every((c) => c === q[0]);
	const needle = cycling ? (q[0] ?? "") : q;
	const start = cycling ? current + 1 : Math.max(current, 0);
	for (let i = 0; i < count; i++) {
		const index = (((start + i) % count) + count) % count;
		if (labels[index]?.trim().toLowerCase().startsWith(needle)) return index;
	}
	return -1;
}

/**
 * Type letters to jump in a list (a select's options): the state over the pure rules above (what
 * counts as a key, the 500ms reset, cycling a repeated letter). One per list.
 */
export interface Typeahead {
	/**
	 * Feeds a key press: the index it moves to (-1 for no match), or undefined when the key is not
	 * type-ahead (the caller handles it). Disabled items are passed over. Call `preventDefault` on
	 * a number.
	 */
	key: (
		event: Pick<
			KeyboardEvent,
			"key" | "ctrlKey" | "metaKey" | "altKey" | "timeStamp"
		>,
		labels: readonly string[],
		current: number,
		disabled?: readonly boolean[],
	) => number | undefined;
	/** Whether a query is in progress (Space then extends it instead of activating). */
	pending: (now: number) => boolean;
	reset: () => void;
}

export function createTypeahead(): Typeahead {
	let typed: TypeAhead | undefined;
	return {
		key(event, labels, current, disabled) {
			if (!isTypeAheadKey(event.key, event, typed, event.timeStamp))
				return undefined;
			typed = typeAhead(typed, event.key, event.timeStamp);
			// a disabled label never matches: blank it rather than shifting the indexes
			const usable = disabled
				? labels.map((label, i) => (disabled[i] ? "" : label))
				: labels;
			return typeAheadMatch(usable, current, typed.query);
		},
		pending: (now) =>
			typed !== undefined &&
			typed.query !== "" &&
			isTypeAheadKey(
				" ",
				{ ctrlKey: false, metaKey: false, altKey: false },
				typed,
				now,
			),
		reset() {
			typed = undefined;
		},
	};
}
