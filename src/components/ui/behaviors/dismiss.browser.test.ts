import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { pushLayer } from "./dismiss";

const removers: (() => void)[] = [];
afterEach(() => {
	for (const remove of removers.splice(0)) remove();
	document.body.replaceChildren();
});

function layer(name: string, parent: Element) {
	const el = document.createElement("div");
	el.dataset.name = name;
	el.textContent = name;
	el.tabIndex = -1;
	parent.append(el);
	const onEscape = vi.fn();
	const onOutside = vi.fn();
	removers.push(
		pushLayer({ contains: (t) => el.contains(t), onEscape, onOutside }),
	);
	return { el, onEscape, onOutside };
}

describe("dismiss (in a browser)", () => {
	it("sends Escape to the top layer only, and nothing beneath sees it", async () => {
		const below = vi.fn();
		window.addEventListener("keydown", below);
		const menu = layer("menu", document.body);
		const sub = layer("sub", menu.el);
		sub.el.focus();
		await userEvent.keyboard("{Escape}");
		expect(sub.onEscape).toHaveBeenCalledOnce();
		expect(menu.onEscape).not.toHaveBeenCalled();
		expect(below).not.toHaveBeenCalled();
		window.removeEventListener("keydown", below);
	});

	it("closes the submenu alone for a press in its menu, and both for one outside", async () => {
		const outside = document.createElement("button");
		outside.textContent = "outside";
		document.body.append(outside);
		const menu = layer("menu", document.body);
		const sub = layer("sub", menu.el);
		await userEvent.click(menu.el, { position: { x: 1, y: 1 } });
		expect(sub.onOutside).toHaveBeenCalledOnce();
		expect(menu.onOutside).not.toHaveBeenCalled();
		await userEvent.click(outside);
		expect(sub.onOutside).toHaveBeenCalledTimes(2);
		expect(menu.onOutside).toHaveBeenCalledOnce();
	});
});
