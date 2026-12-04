/**
 * Locks the page's scroll while a modal is open: one count for every open modal, so nested ones
 * unlock only when the last closes. `scrollbar-gutter: stable` keeps the page from shifting
 * sideways when its scrollbar goes. Returns the unlock.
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
