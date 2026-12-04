import { createEffect, createSignal, onCleanup, untrack } from "solid-js";

/**
 * Keeps a layer mounted (and shown in the top layer) until its exit animation ends, so the
 * `polish` rules for exits apply: a closing layer gets `data-closing` (style its exit on that, e.g.
 * `data-closing:opacity-0`), and is only removed once every transition and animation running on it
 * and inside it has finished. An open one gets `data-open`; style its enter with `@starting-style`.
 *
 * Reduced motion: whatever the styles leave running (a fade) is still waited for; it is the styles'
 * job to drop movement per rule, as the site's CSS does. A safety timeout ends a stuck exit.
 */

export type PresenceState = "open" | "closing" | "closed";

/** The state after `open` changes: closing a shown layer passes through "closing". */
export function nextPresence(
	state: PresenceState,
	open: boolean,
): PresenceState {
	if (open) return "open";
	return state === "closed" ? "closed" : "closing";
}

/** Whether an animation finishes by itself: not an infinite loop. */
export const endsSometime = (animation: Pick<Animation, "effect">): boolean =>
	animation.effect?.getComputedTiming().endTime !== Infinity;

/** Longest an exit may hold a layer before it is removed anyway. */
export const EXIT_TIMEOUT_MS = 1000;

export interface Presence {
	/** Mounted (and shown): open, or closing until the exit ends. */
	present: () => boolean;
	state: () => PresenceState;
}

/**
 * Presence for `element` driven by `open`. Mount the layer while `present()`; the element gets
 * `data-open` / `data-closing` from here.
 */
export function createPresence(
	open: () => boolean,
	element: () => HTMLElement | undefined,
): Presence {
	const [state, setState] = createSignal<PresenceState>(
		untrack(open) ? "open" : "closed",
		{
			ownedWrite: true,
		},
	);
	let generation = 0;
	let timer: ReturnType<typeof setTimeout> | undefined;
	onCleanup(() => clearTimeout(timer));

	createEffect(open, (isOpen) => {
		const next = nextPresence(untrack(state), isOpen);
		generation += 1;
		clearTimeout(timer);
		const el = untrack(element);
		if (next === "open") {
			el?.removeAttribute("data-closing");
			el?.setAttribute("data-open", "");
			setState("open");
			return;
		}
		if (next === "closed" || !el?.isConnected) {
			setState("closed");
			return;
		}
		setState("closing");
		el.removeAttribute("data-open");
		el.setAttribute("data-closing", "");
		const mine = generation;
		const done = () => {
			if (mine !== generation) return;
			clearTimeout(timer);
			el.removeAttribute("data-closing");
			setState("closed");
		};
		// `getAnimations` flushes style, so the exit transitions `data-closing` starts are in it.
		// One that never ends (the chat's typing dots) is not an exit, and would hold it open.
		const running = el.getAnimations({ subtree: true }).filter(endsSometime);
		if (running.length === 0) {
			done();
			return;
		}
		timer = setTimeout(done, EXIT_TIMEOUT_MS);
		void Promise.allSettled(running.map((a) => a.finished)).then(done);
	});

	// a layer mounted already open gets its mark once its element exists
	createEffect(element, (el) => {
		if (el && untrack(state) === "open") el.setAttribute("data-open", "");
	});

	return { present: () => state() !== "closed", state };
}
