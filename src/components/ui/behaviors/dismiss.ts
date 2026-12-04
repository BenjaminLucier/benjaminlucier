import { createEffect } from "solid-js";
import { isImeKey } from "./ime";

/**
 * The kit's layer stack: Escape and a press outside close the top layer only, so a nested layer
 * (a select's list inside a dialog) closes before the one it sits in. Every open kit layer (the
 * select's list, the chat dialog, the phone menu) pushes itself here; the stack owns one listener
 * per event on the document. Escape is heard as it bubbles, so a widget inside a layer that uses
 * Escape itself has its say first and, calling `preventDefault`, keeps the layer open. Presses are
 * heard on their way down, before anything inside can stop them.
 *
 * Layers are `popover="manual"` (and modal `<dialog>`s) rather than `popover="auto"`: the top
 * layer and painting come from the platform, but `auto`'s light dismiss and Escape are not used.
 * Its outside press closes every `auto` popover not an ancestor in the DOM or by invoker, and the
 * `toggle` event that reports it is async. So the stack decides, and it stops the Escape it
 * handled (its `preventDefault` also stops a dialog's own close request).
 *
 * An outside press closes every layer the target is outside of, from the top down, stopping at the
 * first one that holds it. Layers render their nested layers inside their own DOM, which the top
 * layer allows without clipping, and which keeps them out of the `inert` a modal dialog puts on
 * the rest of the page; so "holds" is `contains`.
 */

export interface DismissLayer {
	/**
	 * Whether a press on `target` is inside this layer (its panel, and usually its trigger). The
	 * event is there for a layer whose own element is also its outside: a modal `<dialog>`, whose
	 * backdrop is the dialog element itself, decides by where the press landed.
	 */
	contains: (target: Node, event?: PointerEvent) => boolean;
	/** Escape reached this layer (it is the top one). */
	onEscape: (event: KeyboardEvent) => void;
	/** A press outside this layer and every layer above it. */
	onOutside: (event: PointerEvent) => void;
}

/**
 * The layers a press dismisses, top first: each one above the first that holds the target. Pure,
 * over any `contains`, so the rule is tested without a DOM.
 */
export function layersToDismiss<L extends Pick<DismissLayer, "contains">>(
	stack: readonly L[],
	target: Node,
	event?: PointerEvent,
): L[] {
	const out: L[] = [];
	for (let i = stack.length - 1; i >= 0; i--) {
		const layer = stack[i] as L;
		if (layer.contains(target, event)) break;
		out.push(layer);
	}
	return out;
}

const stack: DismissLayer[] = [];

const onKeyDown = (event: KeyboardEvent) => {
	if (event.key !== "Escape" || event.defaultPrevented || isImeKey(event))
		return;
	const top = stack.at(-1);
	if (!top) return;
	// handled here: no layer underneath, nor a dialog's own cancel, acts on it as well
	event.preventDefault();
	event.stopPropagation();
	top.onEscape(event);
};

const onPointerDown = (event: PointerEvent) => {
	const target = event.composedPath()[0];
	if (!(target instanceof Node)) return;
	for (const layer of layersToDismiss(stack, target, event))
		layer.onOutside(event);
};

/** Pushes `layer` on the stack; returns its removal. */
export function pushLayer(layer: DismissLayer): () => void {
	if (stack.length === 0) {
		document.addEventListener("keydown", onKeyDown);
		document.addEventListener("pointerdown", onPointerDown, true);
	}
	stack.push(layer);
	return () => {
		const index = stack.indexOf(layer);
		if (index !== -1) stack.splice(index, 1);
		if (stack.length === 0) {
			document.removeEventListener("keydown", onKeyDown);
			document.removeEventListener("pointerdown", onPointerDown, true);
		}
	};
}

/** Whether `layer` is the top of the stack (the one Escape reaches). */
export const isTopLayer = (layer: DismissLayer) => stack.at(-1) === layer;

/** Keeps `layer` on the stack while `open` is true (and its owner lives). */
export function useDismiss(open: () => boolean, layer: DismissLayer): void {
	createEffect(open, (isOpen) => (isOpen ? pushLayer(layer) : undefined));
}
