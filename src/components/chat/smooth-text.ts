/**
 * Model output arrives in uneven bursts: a few tokens, a pause, a dozen at once.
 * Drawing each burst as it lands makes the reply stutter. This reveals the text
 * at a steady pace instead, one animation frame at a time, and speeds up with
 * the backlog so it never trails the stream by much and finishes soon after it.
 */

/** Slowest reveal, in characters a second, when there's little waiting. */
const MIN_CPS = 45;
/** How quickly the backlog drains: 5 means about a fifth of a second to catch up. */
const CATCH_UP = 5;

export type SmoothText = {
	/** Adds newly received text to what's being revealed. */
	push: (text: string) => void;
	/** Shows everything received so far, at once (on errors). */
	flush: () => void;
	/** The stream is over; resolves once everything received is shown. */
	end: () => Promise<void>;
};

export function smoothText(
	show: (text: string) => void,
	signal: AbortSignal,
): SmoothText {
	const instant = matchMedia("(prefers-reduced-motion: reduce)").matches;
	let target = "";
	/** Characters shown so far; fractional, so slow frames still add up. */
	let shown = 0;
	let frame = 0;
	let last = 0;
	let ended = false;
	let resolve = () => {};
	const done = new Promise<void>((r) => {
		resolve = r;
	});

	/** The first `n` characters, without splitting an emoji's surrogate pair. */
	const upTo = (n: number) =>
		/[\uD800-\uDBFF]/.test(target[n - 1] ?? "")
			? target.slice(0, n + 1)
			: target.slice(0, n);

	const flush = () => {
		cancelAnimationFrame(frame);
		frame = 0;
		shown = target.length;
		show(target);
		if (ended) resolve();
	};

	const tick = (now: number) => {
		frame = 0;
		if (signal.aborted) return resolve();
		// A long gap (a backgrounded tab) counts as one tenth of a second.
		const dt = last ? Math.min((now - last) / 1000, 0.1) : 1 / 60;
		last = now;
		const backlog = target.length - shown;
		shown = Math.min(
			target.length,
			shown + (MIN_CPS + backlog * CATCH_UP) * dt,
		);
		show(upTo(Math.floor(shown)));
		if (Math.floor(shown) < target.length) {
			frame = requestAnimationFrame(tick);
		} else {
			// Caught up: the next burst starts timing afresh.
			last = 0;
			if (ended) resolve();
		}
	};

	return {
		push(text) {
			target += text;
			if (instant) return flush();
			frame ||= requestAnimationFrame(tick);
		},
		flush,
		end() {
			ended = true;
			// Hidden tabs get no animation frames, so there's nothing to wait for.
			if (instant || document.hidden || !frame) flush();
			return done;
		},
	};
}
