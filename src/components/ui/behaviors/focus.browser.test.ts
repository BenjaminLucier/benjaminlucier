import { afterEach, describe, expect, it } from "vitest";
import { firstTabbable, focusInto, restoreFocus } from "./focus";

afterEach(() => document.body.replaceChildren());

function panel(html: string) {
	const root = document.createElement("div");
	root.tabIndex = -1;
	root.innerHTML = html;
	document.body.append(root);
	return root;
}

describe("focus", () => {
	it("enters at the first tabbable element that can take focus", () => {
		const root = panel(
			'<button disabled>Off</button><div hidden><input aria-label="Hidden"></div><div inert><input aria-label="Inert"></div><input aria-label="Name">',
		);
		expect(firstTabbable(root)?.getAttribute("aria-label")).toBe("Name");
		focusInto(root);
		expect(document.activeElement?.getAttribute("aria-label")).toBe("Name");
	});

	it("takes a given target first, and the root itself when nothing inside can", () => {
		const root = panel('<input aria-label="Name"><textarea></textarea>');
		focusInto(root, () => root.querySelector("textarea"));
		expect(document.activeElement?.tagName).toBe("TEXTAREA");
		const empty = panel("<p>Nothing to focus</p>");
		focusInto(empty);
		expect(document.activeElement).toBe(empty);
	});

	it("restores to the opener from inside or from the body, not from elsewhere", () => {
		const opener = panel("").appendChild(document.createElement("input"));
		const root = panel('<input aria-label="Inside">');
		const other = panel("").appendChild(document.createElement("input"));
		(root.firstElementChild as HTMLElement).focus();
		restoreFocus(opener, root);
		expect(document.activeElement).toBe(opener);
		other.focus();
		restoreFocus(opener, root);
		expect(document.activeElement).toBe(other);
		other.blur();
		restoreFocus(opener, root);
		expect(document.activeElement).toBe(opener);
	});
});
