import { createSignal } from "solid-js";
import { describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import {
	expectNoAxeViolations,
	focused,
	keydown,
	mount,
	until,
} from "~/lib/test-support/browser";
import Select from "./Select";

const options = [
	{ value: "bfs", label: "Breadth-first search" },
	{ value: "dfs", label: "Depth-first search" },
	{ value: "dijkstra", label: "Dijkstra" },
	{ value: "astar", label: "A*" },
] as const;

function setup() {
	let value!: () => string;
	const host = mount(() => {
		const [current, setCurrent] = createSignal<string>("dfs");
		value = current;
		return (
			<div class="flex gap-2 p-4">
				<input aria-label="Before" />
				<Select
					label="Algorithm"
					value={current()}
					options={options}
					onChange={setCurrent}
				/>
				<input aria-label="After" />
			</div>
		);
	});
	const trigger = host.querySelector("[role=combobox]") as HTMLButtonElement;
	const listbox = () => host.querySelector<HTMLElement>("[role=listbox]");
	const active = () =>
		document.getElementById(trigger.getAttribute("aria-activedescendant") ?? "")
			?.textContent;
	return { host, trigger, listbox, active, value: () => value() };
}

describe("Select", () => {
	it("is a combobox named by its label, showing its value", async () => {
		const { trigger } = setup();
		expect(trigger.getAttribute("aria-haspopup")).toBe("listbox");
		expect(trigger.getAttribute("aria-expanded")).toBe("false");
		expect(trigger.textContent).toBe("Depth-first search");
		await expectNoAxeViolations();
	});

	it("opens on the chosen option with Down, as wide as the trigger, focus staying put", async () => {
		const { trigger, listbox, active } = setup();
		trigger.focus();
		await userEvent.keyboard("{ArrowDown}");
		await until(() =>
			expect(listbox()?.parentElement?.matches(":popover-open")).toBe(true),
		);
		expect(focused()).toBe(trigger);
		expect(trigger.getAttribute("aria-expanded")).toBe("true");
		expect(active()).toBe("Depth-first search");
		expect(listbox()?.querySelector("[aria-selected=true]")?.textContent).toBe(
			"Depth-first search",
		);
		const panel = listbox()?.parentElement as HTMLElement;
		expect(Math.round(panel.getBoundingClientRect().width)).toBe(
			Math.round(trigger.getBoundingClientRect().width),
		);
		expect(
			Math.round(
				panel.getBoundingClientRect().top -
					trigger.getBoundingClientRect().bottom,
			),
		).toBe(8);
		await expectNoAxeViolations();
	});

	it("moves without wrapping, and picks with Enter", async () => {
		const { trigger, listbox, active, value } = setup();
		trigger.focus();
		await userEvent.keyboard("{ArrowDown}");
		await until(() => expect(listbox()).not.toBeNull());
		await userEvent.keyboard("{ArrowDown}");
		expect(active()).toBe("Dijkstra");
		await userEvent.keyboard("{End}");
		expect(active()).toBe("A*");
		await userEvent.keyboard("{ArrowDown}");
		expect(active()).toBe("A*");
		await userEvent.keyboard("{Home}");
		expect(active()).toBe("Breadth-first search");
		await userEvent.keyboard("{Enter}");
		expect(value()).toBe("bfs");
		expect(trigger.textContent).toBe("Breadth-first search");
		expect(focused()).toBe(trigger);
		await until(() => expect(listbox()).toBeNull());
	});

	it("jumps by type-ahead, and closes on Escape without picking", async () => {
		const { trigger, listbox, active, value } = setup();
		trigger.focus();
		await userEvent.keyboard("a");
		await until(() => expect(listbox()).not.toBeNull());
		expect(active()).toBe("A*");
		await userEvent.keyboard("{Escape}");
		await until(() => expect(listbox()).toBeNull());
		expect(value()).toBe("dfs");
		expect(focused()).toBe(trigger);
	});

	it("leaves an IME composition's Enter alone", async () => {
		const { trigger, listbox, value } = setup();
		trigger.focus();
		await userEvent.keyboard("{ArrowDown}");
		await until(() => expect(listbox()).not.toBeNull());
		await userEvent.keyboard("{ArrowDown}");
		const event = keydown({ key: "Enter", isComposing: true, keyCode: 229 });
		expect(event.defaultPrevented).toBe(false);
		expect(value()).toBe("dfs");
		expect(listbox()).not.toBeNull();
	});

	it("picks with Space and does not reopen from the key's click", async () => {
		const { trigger, listbox, value } = setup();
		trigger.focus();
		await userEvent.keyboard(" ");
		await until(() => expect(listbox()).not.toBeNull());
		await userEvent.keyboard("{ArrowUp} ");
		expect(value()).toBe("bfs");
		await until(() => expect(listbox()).toBeNull());
		expect(trigger.getAttribute("aria-expanded")).toBe("false");
	});

	it("picks with the pointer, and closes on a press outside", async () => {
		const { host, trigger, listbox, value } = setup();
		await userEvent.click(trigger);
		await until(() => expect(listbox()).not.toBeNull());
		const astar = [
			...(listbox()?.querySelectorAll("[role=option]") ?? []),
		].find((el) => el.textContent === "A*") as HTMLElement;
		await userEvent.click(astar);
		expect(value()).toBe("astar");
		await until(() => expect(listbox()).toBeNull());
		await userEvent.click(trigger);
		await until(() => expect(listbox()).not.toBeNull());
		await userEvent.click(
			host.querySelector("[aria-label=Before]") as HTMLElement,
		);
		await until(() => expect(listbox()).toBeNull());
	});

	it("closes on Tab without picking", async () => {
		const { trigger, listbox, value } = setup();
		trigger.focus();
		await userEvent.keyboard("{ArrowDown}");
		await until(() => expect(listbox()).not.toBeNull());
		await userEvent.keyboard("{ArrowDown}{Tab}");
		await until(() => expect(listbox()).toBeNull());
		expect(value()).toBe("dfs");
	});
});
