import { describe, expect, it } from "vitest";
import { lockScroll } from "./scroll-lock";

describe("lockScroll", () => {
	it("locks while any lock is held, and unlocks with the last", () => {
		const root = document.documentElement;
		const first = lockScroll();
		const second = lockScroll();
		expect(root.style.overflow).toBe("hidden");
		first();
		first();
		expect(root.style.overflow).toBe("hidden");
		second();
		expect(root.style.overflow).toBe("");
	});
});
