import { computePosition, type Placement, transformOrigin } from "./position";

/**
 * DOM glue for `position`: places a floating element (usually a `popover`, so it sits in the top
 * layer, clear of clipping and transformed ancestors) next to an anchor, and keeps it there while
 * the page scrolls or resizes and while either box changes size.
 *
 * It writes what the styles key off: `data-side` and `data-placement` (the side and placement
 * after a flip), `--transform-origin` (the corner nearest the anchor, for origin-aware enter and
 * exit), `--available-height` (room on that side, for a list that scrolls past it) and
 * `--anchor-width` (for a list at least as wide as its field).
 */

/** What a floating element is placed against: anything with a box. */
export type Anchor = Pick<Element, "getBoundingClientRect">;

export interface AnchoredOptions {
	placement?: Placement | undefined;
	gutter?: number | undefined;
	padding?: number | undefined;
	/** Make the floating element exactly as wide as the anchor (a select's list under its trigger). */
	sameWidth?: boolean | undefined;
}

/** Positions `floating` against `anchor` now and on scroll, resize and size changes; returns a stop. */
export function startPositioning(
	anchor: Anchor,
	floating: HTMLElement,
	options: AnchoredOptions = {},
): () => void {
	const style = floating.style;
	// a `popover` is centred by the UA sheet (`inset: 0; margin: auto`): undo that
	style.position = "fixed";
	style.inset = "auto";
	style.margin = "0";
	let frame = 0;
	const update = () => {
		frame = 0;
		const a = anchor.getBoundingClientRect();
		style.setProperty("--anchor-width", `${a.width}px`);
		if (options.sameWidth) style.width = `${Math.round(a.width)}px`;
		const f = floating.getBoundingClientRect();
		const pos = computePosition({
			anchor: { x: a.left, y: a.top, width: a.width, height: a.height },
			floating: { width: f.width, height: f.height },
			// the layout viewport without scrollbars, which is what `position: fixed` measures from
			viewport: {
				width: document.documentElement.clientWidth,
				height: document.documentElement.clientHeight,
			},
			placement: options.placement,
			gutter: options.gutter,
			padding: options.padding,
		});
		style.left = `${Math.round(pos.x)}px`;
		style.top = `${Math.round(pos.y)}px`;
		style.setProperty("--transform-origin", transformOrigin(pos.placement));
		style.setProperty(
			"--available-height",
			`${Math.floor(pos.availableHeight)}px`,
		);
		floating.dataset.side = pos.side;
		floating.dataset.placement = pos.placement;
	};
	const schedule = () => {
		if (!frame) frame = requestAnimationFrame(update);
	};
	update();
	const observer = new ResizeObserver(schedule);
	observer.observe(floating);
	if (anchor instanceof Element) observer.observe(anchor);
	window.addEventListener("resize", schedule);
	window.addEventListener("scroll", schedule, { capture: true, passive: true });
	return () => {
		cancelAnimationFrame(frame);
		observer.disconnect();
		window.removeEventListener("resize", schedule);
		window.removeEventListener("scroll", schedule, true);
	};
}
