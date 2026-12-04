import { describe, expect, it } from "vitest";
import {
	createTypeahead,
	isTypeAheadKey,
	TYPEAHEAD_RESET_MS,
	typeAhead,
	typeAheadMatch,
} from "./typeahead";

const none = { ctrlKey: false, metaKey: false, altKey: false };
const labels = [
	"Rename",
	"Duplicate",
	"Move to…",
	"Make a copy",
	"Delete",
	"  rotate",
];

describe("isTypeAheadKey", () => {
	it("takes single printable characters without command modifiers", () => {
		expect(isTypeAheadKey("a", none, undefined, 0)).toBe(true);
		expect(isTypeAheadKey("ArrowDown", none, undefined, 0)).toBe(false);
		expect(isTypeAheadKey("a", { ...none, metaKey: true }, undefined, 0)).toBe(
			false,
		);
		expect(isTypeAheadKey("a", { ...none, ctrlKey: true }, undefined, 0)).toBe(
			false,
		);
	});

	it("leaves a lone space to activate the item, but takes it mid-query", () => {
		expect(isTypeAheadKey(" ", none, undefined, 0)).toBe(false);
		expect(isTypeAheadKey(" ", none, { query: "new", at: 100 }, 200)).toBe(
			true,
		);
		expect(
			isTypeAheadKey(
				" ",
				none,
				{ query: "new", at: 0 },
				TYPEAHEAD_RESET_MS + 1,
			),
		).toBe(false);
	});
});

describe("typeAhead", () => {
	it("accumulates quick keys and restarts after a pause", () => {
		const first = typeAhead(undefined, "M", 0);
		expect(first).toEqual({ query: "m", at: 0 });
		expect(typeAhead(first, "a", 100).query).toBe("ma");
		expect(typeAhead(first, "d", TYPEAHEAD_RESET_MS + 1).query).toBe("d");
	});
});

describe("typeAheadMatch", () => {
	it("moves to the next item starting with a letter, wrapping", () => {
		expect(typeAheadMatch(labels, 0, "d")).toBe(1);
		expect(typeAheadMatch(labels, 1, "d")).toBe(4);
		expect(typeAheadMatch(labels, 4, "d")).toBe(1);
	});

	it("starts from the top when nothing is focused", () => {
		expect(typeAheadMatch(labels, -1, "r")).toBe(0);
	});

	it("cycles through items when the same letter repeats", () => {
		expect(typeAheadMatch(labels, 2, "mm")).toBe(3);
		expect(typeAheadMatch(labels, 3, "mmm")).toBe(2);
	});

	it("matches a longer prefix, keeping the current item while it still matches", () => {
		expect(typeAheadMatch(labels, 2, "ma")).toBe(3);
		expect(typeAheadMatch(labels, 3, "mak")).toBe(3);
		expect(typeAheadMatch(labels, 0, "ro")).toBe(5);
	});

	it("is case-insensitive and ignores leading whitespace", () => {
		expect(typeAheadMatch(labels, 0, "ROT")).toBe(5);
	});

	it("returns -1 for no match or nothing to search", () => {
		expect(typeAheadMatch(labels, 0, "z")).toBe(-1);
		expect(typeAheadMatch([], 0, "a")).toBe(-1);
		expect(typeAheadMatch(labels, 0, "")).toBe(-1);
	});
});

const press = (key: string, timeStamp: number) => ({
	key,
	timeStamp,
	ctrlKey: false,
	metaKey: false,
	altKey: false,
});
const fruit = ["Apple", "Banana", "Blueberry", "Cherry"];

describe("createTypeahead", () => {
	it("jumps to the next label starting with the typed letters", () => {
		const t = createTypeahead();
		expect(t.key(press("b", 0), fruit, 0)).toBe(1);
		expect(t.key(press("l", 100), fruit, 1)).toBe(2);
	});

	it("cycles through a repeated letter", () => {
		const t = createTypeahead();
		expect(t.key(press("b", 0), fruit, 0)).toBe(1);
		expect(t.key(press("b", 100), fruit, 1)).toBe(2);
	});

	it("passes over disabled items", () => {
		const t = createTypeahead();
		expect(t.key(press("b", 0), fruit, 0, [false, true, false, false])).toBe(2);
	});

	it("starts over after a pause, and leaves other keys alone", () => {
		const t = createTypeahead();
		t.key(press("b", 0), fruit, 0);
		expect(t.key(press("c", 2000), fruit, 1)).toBe(3);
		expect(t.key(press("ArrowDown", 2100), fruit, 3)).toBeUndefined();
	});

	it("reports a query in progress, so Space extends it", () => {
		const t = createTypeahead();
		expect(t.pending(0)).toBe(false);
		t.key(press("b", 0), fruit, 0);
		expect(t.pending(100)).toBe(true);
		expect(t.pending(5000)).toBe(false);
		t.reset();
		expect(t.pending(100)).toBe(false);
	});
});
