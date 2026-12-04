import { describe, expect, it } from "vitest";
import { rovingStep } from "./roving";

const none = (n: number) => Array.from({ length: n }, () => false);

describe("rovingStep", () => {
	it("moves down and up, wrapping by default", () => {
		expect(rovingStep("ArrowDown", 0, none(3))).toBe(1);
		expect(rovingStep("ArrowDown", 2, none(3))).toBe(0);
		expect(rovingStep("ArrowUp", 0, none(3))).toBe(2);
	});

	it("stays at the ends without wrap", () => {
		expect(rovingStep("ArrowDown", 2, none(3), { wrap: false })).toBe(2);
		expect(rovingStep("ArrowUp", 0, none(3), { wrap: false })).toBe(0);
	});

	it("starts at the first or last item when nothing is current", () => {
		expect(rovingStep("ArrowDown", -1, none(3))).toBe(0);
		expect(rovingStep("ArrowUp", -1, none(3))).toBe(2);
	});

	it("skips disabled items, Home and End included", () => {
		const disabled = [true, false, true, false, true];
		expect(rovingStep("ArrowDown", 1, disabled)).toBe(3);
		expect(rovingStep("ArrowDown", 3, disabled)).toBe(1);
		expect(rovingStep("Home", 3, disabled)).toBe(1);
		expect(rovingStep("End", 1, disabled)).toBe(3);
	});

	it("reaches nothing when every item is disabled", () => {
		expect(rovingStep("ArrowDown", -1, [true, true])).toBeUndefined();
		expect(rovingStep("Home", -1, [true, true])).toBeUndefined();
	});

	it("follows the orientation", () => {
		expect(rovingStep("ArrowRight", 0, none(3))).toBeUndefined();
		expect(
			rovingStep("ArrowRight", 0, none(3), { orientation: "horizontal" }),
		).toBe(1);
		expect(
			rovingStep("ArrowDown", 0, none(3), { orientation: "horizontal" }),
		).toBeUndefined();
		expect(
			rovingStep("ArrowLeft", 0, none(3), {
				orientation: "horizontal",
				rtl: true,
			}),
		).toBe(1);
		expect(rovingStep("ArrowRight", 0, none(3), { orientation: "both" })).toBe(
			1,
		);
	});

	it("pages by ten, clamped to the ends", () => {
		expect(rovingStep("PageDown", 0, none(30))).toBe(10);
		expect(rovingStep("PageDown", 25, none(30))).toBe(29);
		expect(rovingStep("PageUp", 5, none(30))).toBe(0);
		expect(rovingStep("PageDown", 0, none(30), { page: 0 })).toBeUndefined();
	});

	it("ignores other keys and empty lists", () => {
		expect(rovingStep("a", 0, none(3))).toBeUndefined();
		expect(rovingStep("ArrowDown", -1, [])).toBeUndefined();
	});
});
