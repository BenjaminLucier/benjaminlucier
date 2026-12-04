import { createEffect, untrack } from "solid-js";
import {
	type Anchor,
	type AnchoredOptions,
	startPositioning,
} from "./anchored";
import { useDismiss } from "./dismiss";
import { createPresence, type Presence } from "./presence";

/**
 * One floating layer, put together from the behaviors: `presence` keeps it mounted through its
 * exit, the `popover` attribute (render the panel with `popover="manual"`) puts it in the top
 * layer while present, `anchored` places it against its anchor, and `dismiss` gives it Escape and
 * the outside press while open. Mount the panel while `present()`.
 */
export interface LayerOptions {
	open: () => boolean;
	panel: () => HTMLElement | undefined;
	/** What it is placed against; undefined leaves placement to the caller's styles. */
	anchor?: (() => Anchor | undefined) | undefined;
	position?: (() => AnchoredOptions) | undefined;
	/** The element that opened it, passed to `showPopover({ source })` where supported. */
	source?: (() => HTMLElement | undefined) | undefined;
	/** Elements besides the panel that count as inside (its trigger). */
	inside?: (() => readonly (Node | undefined)[]) | undefined;
	onEscape: (event: KeyboardEvent) => void;
	onOutside: (event: PointerEvent) => void;
}

export function createLayer(options: LayerOptions): Presence {
	const presence = createPresence(options.open, options.panel);
	createEffect(
		() => (presence.present() ? options.panel() : undefined),
		(el) => {
			if (!el) return;
			// `source` ties the popover to its opener for assistive tech where supported; older
			// engines ignore the dictionary
			if (el.popover && !el.matches(":popover-open")) {
				const source = untrack(() => options.source?.());
				el.showPopover(source ? { source } : undefined);
			}
			const anchor = untrack(() => options.anchor?.());
			const stop = anchor
				? startPositioning(
						anchor,
						el,
						untrack(() => options.position?.()) ?? {},
					)
				: undefined;
			return () => {
				stop?.();
				if (el.isConnected && el.matches(":popover-open")) el.hidePopover();
			};
		},
	);
	useDismiss(options.open, {
		contains: (target) =>
			(options.panel()?.contains(target) ?? false) ||
			(options.inside?.().some((node) => node?.contains(target)) ?? false),
		onEscape: options.onEscape,
		onOutside: options.onOutside,
	});
	return presence;
}
