import { describe, expect, it } from "vitest";
import { isImeEnter } from "./ime";

describe("isImeEnter", () => {
	it("is false for a plain Enter", () => {
		expect(isImeEnter({ isComposing: false, keyCode: 13 })).toBe(false);
	});

	it("is true while a composition is open (Chromium, Firefox)", () => {
		expect(isImeEnter({ isComposing: true, keyCode: 229 })).toBe(true);
		expect(isImeEnter({ isComposing: true, keyCode: 13 })).toBe(true);
	});

	it("is true for Safari's Enter that ends a composition after compositionend", () => {
		expect(isImeEnter({ isComposing: false, keyCode: 229 })).toBe(true);
	});
});
