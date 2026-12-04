/**
 * Pure anchored placement for the kit's floating layers (here, the select's list). Viewport-fixed
 * coordinates: feed it `getBoundingClientRect()` values and apply the result with `position:
 * fixed` (`anchored` does). Side, align, flip and clamp to the viewport, plus the room left on
 * the chosen side (`availableHeight`, for a list that scrolls past it) and the
 * transform origin an enter/exit animation grows from. When CSS anchor positioning reaches the
 * Baseline target, this module and `anchored` are what change.
 */

export type Side = "top" | "bottom" | "left" | "right";
export type Align = "start" | "center" | "end";
export type Placement = Side | `${Side}-start` | `${Side}-end`;

export interface Box {
	x: number;
	y: number;
	width: number;
	height: number;
}
export interface Size {
	width: number;
	height: number;
}

export interface PositionInput {
	anchor: Box;
	floating: Size;
	viewport: Size;
	placement?: Placement | undefined;
	/** Gap between anchor and floating element along the main axis. */
	gutter?: number | undefined;
	/** Minimum distance kept from viewport edges. */
	padding?: number | undefined;
}

export interface PositionResult {
	x: number;
	y: number;
	/** The placement actually used (differs from the requested one after a flip). */
	placement: Placement;
	/** The side actually used, for `data-side`. */
	side: Side;
	/** Room between the anchor and the viewport edge on a top/bottom side, less the padding. */
	availableHeight: number;
}

const OPPOSITE: Record<Side, Side> = {
	top: "bottom",
	bottom: "top",
	left: "right",
	right: "left",
};

export function parsePlacement(p: Placement): { side: Side; align: Align } {
	const [side, align] = p.split("-") as [Side, "start" | "end" | undefined];
	return { side, align: align ?? "center" };
}

function place(anchor: Box, f: Size, side: Side, align: Align, gutter: number) {
	let x: number;
	let y: number;
	if (side === "top" || side === "bottom") {
		y =
			side === "top"
				? anchor.y - f.height - gutter
				: anchor.y + anchor.height + gutter;
		x =
			align === "start"
				? anchor.x
				: align === "end"
					? anchor.x + anchor.width - f.width
					: anchor.x + (anchor.width - f.width) / 2;
	} else {
		x =
			side === "left"
				? anchor.x - f.width - gutter
				: anchor.x + anchor.width + gutter;
		y =
			align === "start"
				? anchor.y
				: align === "end"
					? anchor.y + anchor.height - f.height
					: anchor.y + (anchor.height - f.height) / 2;
	}
	return { x, y };
}

function fitsMain(
	pos: { x: number; y: number },
	f: Size,
	side: Side,
	vp: Size,
	pad: number,
) {
	if (side === "top") return pos.y >= pad;
	if (side === "bottom") return pos.y + f.height <= vp.height - pad;
	if (side === "left") return pos.x >= pad;
	return pos.x + f.width <= vp.width - pad;
}

function clamp(v: number, min: number, max: number): number {
	// If the floating element is larger than the viewport, pin to the start edge.
	return max < min ? min : Math.min(Math.max(v, min), max);
}

/** Room on `side` between the anchor and the viewport edge (vertical sides only; else the viewport). */
function room(
	anchor: Box,
	side: Side,
	vp: Size,
	gutter: number,
	pad: number,
): number {
	if (side === "top") return anchor.y - gutter - pad;
	if (side === "bottom")
		return vp.height - (anchor.y + anchor.height) - gutter - pad;
	return vp.height - 2 * pad;
}

export function computePosition(input: PositionInput): PositionResult {
	const { anchor, floating, viewport } = input;
	const gutter = input.gutter ?? 4;
	const pad = input.padding ?? 4;
	const requested = input.placement ?? "bottom-start";
	const { side, align: requestedAlign } = parsePlacement(requested);
	const align = requestedAlign;

	let usedSide = side;
	let pos = place(anchor, floating, side, align, gutter);
	if (!fitsMain(pos, floating, side, viewport, pad)) {
		const flippedSide = OPPOSITE[side];
		const flipped = place(anchor, floating, flippedSide, align, gutter);
		if (fitsMain(flipped, floating, flippedSide, viewport, pad)) {
			pos = flipped;
			usedSide = flippedSide;
		} else if (side === "top" || side === "bottom") {
			// neither fits: take the roomier side, so a list squeezed by the edge scrolls in the most space
			const here = room(anchor, side, viewport, gutter, pad);
			const there = room(anchor, flippedSide, viewport, gutter, pad);
			if (there > here) {
				pos = flipped;
				usedSide = flippedSide;
			}
		}
	}

	const x = clamp(pos.x, pad, viewport.width - floating.width - pad);
	const y = clamp(pos.y, pad, viewport.height - floating.height - pad);
	const placement: Placement =
		align === "center" ? usedSide : `${usedSide}-${align}`;
	return {
		x,
		y,
		placement,
		side: usedSide,
		availableHeight: Math.max(0, room(anchor, usedSide, viewport, gutter, pad)),
	};
}

/**
 * The CSS `transform-origin` for a resolved placement: the corner (or edge middle) nearest the
 * anchor, so the layer grows out of what opened it whichever way it flipped.
 */
export function transformOrigin(placement: Placement): string {
	const { side, align } = parsePlacement(placement);
	const along = (start: string, end: string) =>
		align === "start" ? start : align === "end" ? end : "center";
	if (side === "top") return `${along("left", "right")} bottom`;
	if (side === "bottom") return `${along("left", "right")} top`;
	if (side === "left") return `right ${along("top", "bottom")}`;
	return `left ${along("top", "bottom")}`;
}
