import { describe, expect, it } from "vitest";
import { layersToDismiss } from "./dismiss";

/** A fake layer holding the named nodes (a submenu's nodes are also its menu's). */
const layer = (name: string, holds: string[]) => ({
	name,
	contains: (target: Node) =>
		holds.includes((target as unknown as { id: string }).id),
});
const node = (id: string) => ({ id }) as unknown as Node;

describe("layersToDismiss", () => {
	const menu = layer("menu", ["menu", "sub"]);
	const sub = layer("sub", ["sub"]);
	const stack = [menu, sub];

	it("closes every layer for a press outside them all, top first", () => {
		expect(layersToDismiss(stack, node("page")).map((l) => l.name)).toEqual([
			"sub",
			"menu",
		]);
	});

	it("closes only the submenu for a press in its menu", () => {
		expect(layersToDismiss(stack, node("menu")).map((l) => l.name)).toEqual([
			"sub",
		]);
	});

	it("closes nothing for a press in the top layer", () => {
		expect(layersToDismiss(stack, node("sub"))).toEqual([]);
	});

	it("closes nothing with no layers open", () => {
		expect(layersToDismiss([], node("page"))).toEqual([]);
	});
});
