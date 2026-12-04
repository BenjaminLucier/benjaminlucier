/**
 * Focus for the kit's layers: in on open, and back to the opener on close. From incredible's
 * `ui/focus` and `ui/behaviors/focus`, without what the site has no use for (radio groups, focus
 * recovery in lists).
 */

/** Elements that take Tab focus. */
export const TABBABLE =
	'a[href], button:not(:disabled), input:not([type="hidden"]):not(:disabled), select:not(:disabled), textarea:not(:disabled), summary, [contenteditable="true"], [tabindex]:not([tabindex="-1"])';

/**
 * The first tabbable element in `root` that can take focus right now: rendered, and not inside an
 * `inert` subtree. Call it once `root` is displayed: nothing inside a `display: none` element
 * counts.
 */
export function firstTabbable(root: Element): HTMLElement | undefined {
	return [...root.querySelectorAll<HTMLElement>(TABBABLE)].find(
		(el) => el.checkVisibility() && !el.closest("[inert]"),
	);
}

/** Whether focus is inside `root`, or was lost to the page body (its element was removed). */
export function focusWithinOrLost(root: Element | undefined): boolean {
	const active = document.activeElement;
	return (
		!active || active === document.body || (root?.contains(active) ?? false)
	);
}

/**
 * Moves focus into `root` once it is displayed: `target` when it gives one, else its first
 * tabbable element, else `root` itself. A layer can be in the DOM a frame before it is displayed,
 * where `focus()` does nothing, so it waits a frame for that. Returns a cancel.
 */
export function focusInto(
	root: HTMLElement,
	target?: () => HTMLElement | null | undefined,
): () => void {
	const enter = () =>
		(target?.() ?? firstTabbable(root) ?? root).focus({ preventScroll: true });
	if (root.checkVisibility()) {
		enter();
		return () => {};
	}
	const frame = requestAnimationFrame(enter);
	return () => cancelAnimationFrame(frame);
}

/**
 * Hands focus back to `opener` when it is in `root` or was lost to the body (its element was
 * removed); not when the user already moved it elsewhere (a click on another control).
 */
export function restoreFocus(
	opener: HTMLElement | undefined,
	root: Element | undefined,
): void {
	if (opener?.isConnected && focusWithinOrLost(root))
		opener.focus({ preventScroll: true });
}
