import { createSignal, Show } from "solid-js";
import { describe, expect, it } from "vitest";
import { mount, until } from "~/lib/test-support/browser";
import { createPresence } from "./presence";

function setup(style: string) {
	let setOpen!: (open: boolean) => void;
	const host = mount(() => {
		const [open, set] = createSignal(true);
		const [el, setEl] = createSignal<HTMLElement>();
		setOpen = set;
		const presence = createPresence(open, el);
		return (
			<Show when={presence.present()}>
				<div ref={setEl} class="layer">
					<span class="dot">Layer</span>
				</div>
			</Show>
		);
	});
	const sheet = document.createElement("style");
	sheet.textContent = style;
	host.append(sheet);
	return { host, layer: () => host.querySelector(".layer"), setOpen };
}

describe("presence", () => {
	it("marks an open layer, and keeps it through its exit", async () => {
		const { layer, setOpen } = setup(
			".layer { transition: opacity 200ms } .layer[data-closing] { opacity: 0 }",
		);
		await until(() => expect(layer()?.hasAttribute("data-open")).toBe(true));
		// shown and styled, as on a page, so there is a style to transition from
		await new Promise(requestAnimationFrame);
		await new Promise(requestAnimationFrame);
		setOpen(false);
		await until(() => expect(layer()?.hasAttribute("data-closing")).toBe(true));
		await until(() => expect(layer()).toBeNull());
	});

	it("does not wait on an endless animation inside it", async () => {
		const { layer, setOpen } = setup(
			"@keyframes spin { to { rotate: 1turn } } .dot { display: block; animation: spin 1s infinite }",
		);
		await until(() => expect(layer()).not.toBeNull());
		setOpen(false);
		// well inside the safety timeout an endless animation would run into
		await until(() => expect(layer()).toBeNull(), 300);
	});
});
