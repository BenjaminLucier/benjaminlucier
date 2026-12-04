/**
 * Keyboard movement through a list of items, as an index over them: Up/Down (or Left/Right),
 * Home/End and PageUp/PageDown, passing over disabled items. Pure, so it serves both a roving
 * tabindex and `aria-activedescendant` (focus stays on a trigger and the item is only
 * highlighted: the select).
 */

export type Orientation = "vertical" | "horizontal" | "both";

export interface RovingOptions {
	orientation?: Orientation | undefined;
	/** Past the last item comes the first again (and back). Default true, as native menus do. */
	wrap?: boolean | undefined;
	/** Right-to-left: Left moves forward in a horizontal list. */
	rtl?: boolean | undefined;
	/** How far PageUp/PageDown jump; 0 leaves those keys alone. Default 10. */
	page?: number | undefined;
}

/**
 * Where `key` moves from `current` (-1 when nothing is current) over items where `disabled[i]`
 * marks one to skip; undefined when the key is not this list's or nothing can be reached. With
 * nothing current, forward starts at the first item and back at the last.
 */
export function rovingStep(
	key: string,
	current: number,
	disabled: readonly boolean[],
	options: RovingOptions = {},
): number | undefined {
	const count = disabled.length;
	if (count === 0) return undefined;
	const orientation = options.orientation ?? "vertical";
	const wrap = options.wrap ?? true;
	const page = options.page ?? 10;
	const vertical = orientation !== "horizontal";
	const horizontal = orientation !== "vertical";
	const forward = options.rtl ? "ArrowLeft" : "ArrowRight";
	const back = options.rtl ? "ArrowRight" : "ArrowLeft";

	const enabled = (i: number) => i >= 0 && i < count && !disabled[i];
	/** The first enabled index from `from` stepping by `dir`, wrapping when allowed. */
	const seek = (
		from: number,
		dir: 1 | -1,
		wraps: boolean,
	): number | undefined => {
		for (let n = 0, i = from; n < count; n++, i += dir) {
			if (i >= count || i < 0) {
				if (!wraps) return undefined;
				i = (i + count) % count;
			}
			if (enabled(i)) return i;
		}
		return undefined;
	};
	const step = (dir: 1 | -1) => {
		if (current < 0) return seek(dir === 1 ? 0 : count - 1, dir, false);
		return seek(current + dir, dir, wrap) ?? current;
	};

	if ((vertical && key === "ArrowDown") || (horizontal && key === forward))
		return step(1);
	if ((vertical && key === "ArrowUp") || (horizontal && key === back))
		return step(-1);
	if (key === "Home") return seek(0, 1, false);
	if (key === "End") return seek(count - 1, -1, false);
	if (page > 0 && key === "PageDown") {
		return (
			seek(Math.min(Math.max(current, 0) + page, count - 1), -1, false) ??
			step(1)
		);
	}
	if (page > 0 && key === "PageUp") {
		return seek(Math.max(current - page, 0), 1, false) ?? step(-1);
	}
	return undefined;
}
