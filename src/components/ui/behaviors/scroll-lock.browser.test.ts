import { describe, expect, it, vi } from "vitest";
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

	it("reserves no scrollbar gutter on a page that has no scrollbar", () => {
		const root = document.documentElement;
		expect(window.innerWidth).toBe(root.clientWidth);
		const unlock = lockScroll();
		expect(root.style.scrollbarGutter).toBe("");
		expect(root.clientWidth).toBe(window.innerWidth);
		unlock();
	});

	it("keeps a scrollbar's space while locked", () => {
		const root = document.documentElement;
		// headless engines draw no scrollbar that takes width: stand in a 15px one
		const wide = vi
			.spyOn(window, "innerWidth", "get")
			.mockReturnValue(root.clientWidth + 15);
		try {
			const unlock = lockScroll();
			expect(root.style.scrollbarGutter).toBe("stable");
			unlock();
			expect(root.style.scrollbarGutter).toBe("");
		} finally {
			wide.mockRestore();
		}
	});
});
