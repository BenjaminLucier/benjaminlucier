/**
 * Locks the page's scroll while a modal is open: one count for every open modal, so nested ones
 * unlock only when the last closes. When the page has a scrollbar of its own,
 * `scrollbar-gutter: stable` keeps its space so nothing shifts sideways as it goes. A page without
 * one (an app shell that scrolls its panes, not the page) gets no gutter: it would add an empty
 * strip where no scrollbar was and push everything left. Returns the unlock.
 */
let count = 0;
let saved: { overflow: string; gutter: string } | undefined;

export function lockScroll(): () => void {
	const root = document.documentElement;
	if (count++ === 0) {
		saved = {
			overflow: root.style.overflow,
			gutter: root.style.scrollbarGutter,
		};
		// overlay scrollbars take no width, so this is also 0 wherever they float over the page
		if (window.innerWidth > root.clientWidth)
			root.style.scrollbarGutter = "stable";
		root.style.overflow = "hidden";
	}
	let done = false;
	return () => {
		if (done) return;
		done = true;
		if (--count === 0 && saved) {
			root.style.overflow = saved.overflow;
			root.style.scrollbarGutter = saved.gutter;
			saved = undefined;
		}
	};
}
