import { describe, expect, it } from "vitest";
import { endsSometime, nextPresence } from "./presence";

describe("nextPresence", () => {
	it("opens from any state", () => {
		expect(nextPresence("closed", true)).toBe("open");
		expect(nextPresence("closing", true)).toBe("open");
	});

	it("closes a shown layer through closing, and leaves a closed one closed", () => {
		expect(nextPresence("open", false)).toBe("closing");
		expect(nextPresence("closing", false)).toBe("closing");
		expect(nextPresence("closed", false)).toBe("closed");
	});
});

describe("endsSometime", () => {
	const timed = (endTime: number) => ({
		effect: {
			getComputedTiming: () => ({ endTime }),
		} as unknown as AnimationEffect,
	});

	it("waits for a finite exit, not an endless loop", () => {
		expect(endsSometime(timed(140))).toBe(true);
		expect(endsSometime(timed(Infinity))).toBe(false);
	});
});
