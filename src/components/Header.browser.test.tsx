import { describe, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";
import {
	expectNoAxeViolations,
	focused,
	mount,
	until,
} from "~/lib/test-support/browser";
import Header from "./Header";

async function setup() {
	// a phone, where the bar has the menu toggle
	await page.viewport(390, 800);
	const host = mount(() => (
		<>
			<Header />
			<input aria-label="Page field" />
		</>
	));
	const toggle = host.querySelector('[aria-label="Menu"]') as HTMLButtonElement;
	const menu = () => host.querySelector<HTMLElement>("#mobile-nav");
	return { host, toggle, menu };
}

async function openMenu(
	toggle: HTMLButtonElement,
	menu: () => HTMLElement | null,
) {
	await userEvent.click(toggle);
	await until(() => expect(menu()).not.toBeNull());
}

describe("Header phone menu", () => {
	it("is a disclosure: the toggle shows and hides the menu, and the page can't scroll", async () => {
		const { toggle, menu } = await setup();
		expect(toggle.getAttribute("aria-expanded")).toBe("false");
		expect(menu()).toBeNull();
		await openMenu(toggle, menu);
		expect(toggle.getAttribute("aria-expanded")).toBe("true");
		expect(toggle.getAttribute("aria-controls")).toBe("mobile-nav");
		expect(document.documentElement.style.overflow).toBe("hidden");
		await expectNoAxeViolations();
		await userEvent.click(toggle);
		await until(() => expect(menu()).toBeNull());
		expect(toggle.getAttribute("aria-expanded")).toBe("false");
		expect(document.documentElement.style.overflow).toBe("");
	});

	it("closes on Escape, back on the toggle", async () => {
		const { toggle, menu } = await setup();
		await openMenu(toggle, menu);
		menu()?.querySelector("a")?.focus();
		await userEvent.keyboard("{Escape}");
		await until(() => expect(menu()).toBeNull());
		expect(focused()).toBe(toggle);
	});

	it("closes on a press on the bar, and not on one in the menu", async () => {
		const { host, toggle, menu } = await setup();
		await openMenu(toggle, menu);
		await userEvent.click(menu() as HTMLElement, { position: { x: 5, y: 5 } });
		expect(menu()).not.toBeNull();
		// on "Using", clear of the tagline's link
		await userEvent.click(host.querySelector("nav p") as HTMLElement, {
			position: { x: 2, y: 2 },
		});
		await until(() => expect(menu()).toBeNull());
	});

	it("closes when focus moves on past it, not while it moves within", async () => {
		const { host, toggle, menu } = await setup();
		await openMenu(toggle, menu);
		const links = [...(menu()?.querySelectorAll("a") ?? [])];
		links[0]?.focus();
		links.at(-1)?.focus();
		expect(menu()).not.toBeNull();
		(host.querySelector('[aria-label="Page field"]') as HTMLElement).focus();
		await until(() => expect(menu()).toBeNull());
	});
});
