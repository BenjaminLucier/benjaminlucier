import { describe, expect, it } from "vitest";
import { computePosition, transformOrigin } from "./position";

const viewport = { width: 1000, height: 800 };
const floating = { width: 200, height: 100 };

describe("computePosition", () => {
	it("places below, aligned to start", () => {
		const r = computePosition({
			anchor: { x: 100, y: 50, width: 60, height: 20 },
			floating,
			viewport,
			placement: "bottom-start",
			gutter: 4,
		});
		expect(r).toMatchObject({
			x: 100,
			y: 74,
			placement: "bottom-start",
			side: "bottom",
		});
	});

	it("centers on the cross axis by default", () => {
		const r = computePosition({
			anchor: { x: 400, y: 100, width: 100, height: 20 },
			floating,
			viewport,
			placement: "bottom",
			gutter: 0,
		});
		expect(r.x).toBe(350);
	});

	it("flips to the top when there is no room below", () => {
		const r = computePosition({
			anchor: { x: 100, y: 760, width: 60, height: 20 },
			floating,
			viewport,
			placement: "bottom-start",
			gutter: 4,
		});
		expect(r.placement).toBe("top-start");
		expect(r.y).toBe(760 - 100 - 4);
	});

	it("keeps the requested side when neither side fits", () => {
		const r = computePosition({
			anchor: { x: 0, y: 40, width: 10, height: 10 },
			floating: { width: 50, height: 700 },
			viewport,
			placement: "bottom",
		});
		expect(r.placement).toBe("bottom");
		expect(r.y).toBeGreaterThanOrEqual(4);
	});

	it("clamps horizontally into the viewport", () => {
		const r = computePosition({
			anchor: { x: 950, y: 10, width: 40, height: 20 },
			floating,
			viewport,
			placement: "bottom-start",
			padding: 8,
		});
		expect(r.x).toBe(1000 - 200 - 8);
	});

	it("flips a right-side submenu to the left near the right edge", () => {
		const r = computePosition({
			anchor: { x: 850, y: 100, width: 140, height: 24 },
			floating,
			viewport,
			placement: "right-start",
			gutter: 2,
		});
		expect(r.placement).toBe("left-start");
		expect(r.x).toBe(850 - 200 - 2);
		expect(r.y).toBe(100);
	});

	it("flips to the roomier side when neither fits, and says how much room there is", () => {
		const r = computePosition({
			anchor: { x: 10, y: 600, width: 60, height: 20 },
			floating: { width: 100, height: 700 },
			viewport,
			placement: "bottom-start",
			gutter: 4,
			padding: 8,
		});
		expect(r.side).toBe("top");
		expect(r.availableHeight).toBe(600 - 4 - 8);
	});
});

describe("transformOrigin", () => {
	it("grows from the corner nearest the anchor", () => {
		expect(transformOrigin("bottom-start")).toBe("left top");
		expect(transformOrigin("top-end")).toBe("right bottom");
		expect(transformOrigin("right-start")).toBe("left top");
		expect(transformOrigin("left")).toBe("right center");
	});
});
