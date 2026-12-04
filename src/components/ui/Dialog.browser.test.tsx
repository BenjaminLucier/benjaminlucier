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
import Dialog from "./Dialog";

function setup(options: { fullScreen?: boolean } = {}) {
	let isOpen!: () => boolean;
	let show!: () => void;
	const host = mount(() => {
		const [open, setOpen] = createSignal(false);
		isOpen = open;
		show = () => setOpen(true);
		let opener: HTMLButtonElement | undefined;
		return (
			<>
				<button
					type="button"
					ref={(el) => {
						opener = el;
					}}
					onClick={() => setOpen(true)}
				>
					Open
				</button>
				<input aria-label="Behind" />
				<Dialog
					open={open()}
					onClose={() => setOpen(false)}
					labelledBy="dialog-title"
					describedBy="dialog-text"
					initialFocus={(dialog) => dialog.querySelector("textarea")}
					opener={() => opener}
					class={
						options.fullScreen
							? "chat-dialog fixed inset-0 flex h-dvh flex-col bg-paper"
							: "m-auto p-6"
					}
				>
					<h2 id="dialog-title">Ask about Ben</h2>
					<p id="dialog-text">An AI assistant. It can be wrong.</p>
					<button type="button" onClick={() => setOpen(false)}>
						Close
					</button>
					<textarea aria-label="Message" />
				</Dialog>
			</>
		);
	});
	const opener = host.querySelector("button") as HTMLButtonElement;
	const behind = host.querySelector(
		'[aria-label="Behind"]',
	) as HTMLInputElement;
	const dialog = () => host.querySelector("dialog");
	const message = () =>
		host.querySelector('[aria-label="Message"]') as HTMLTextAreaElement | null;
	return {
		host,
		opener,
		behind,
		dialog,
		message,
		isOpen: () => isOpen(),
		show: () => show(),
	};
}

async function open(
	opener: HTMLButtonElement,
	dialog: () => HTMLDialogElement | null,
) {
	opener.focus();
	await userEvent.keyboard("{Enter}");
	await until(() => expect(dialog()?.matches(":modal")).toBe(true));
}

describe("Dialog", () => {
	it("opens modal on its initial focus, named and described, the page inert and still", async () => {
		const { opener, behind, dialog, message } = setup();
		await open(opener, dialog);
		await until(() => expect(focused()).toBe(message()));
		expect(dialog()?.getAttribute("aria-labelledby")).toBe("dialog-title");
		expect(dialog()?.getAttribute("aria-describedby")).toBe("dialog-text");
		behind.focus();
		expect(focused()).toBe(message());
		expect(document.documentElement.style.overflow).toBe("hidden");
		await expectNoAxeViolations();
	});

	it("closes on Escape through its exit, and hands focus back to its opener", async () => {
		const { opener, dialog, isOpen } = setup({ fullScreen: true });
		await open(opener, dialog);
		await until(() => expect(dialog()?.hasAttribute("data-open")).toBe(true));
		await userEvent.keyboard("{Escape}");
		expect(isOpen()).toBe(false);
		// held for its exit animation, then gone
		expect(dialog()?.hasAttribute("data-closing")).toBe(true);
		await until(() => expect(dialog()).toBeNull());
		expect(focused()).toBe(opener);
		expect(document.documentElement.style.overflow).toBe("");
	});

	it("goes back to its opener even when focus wasn't on it (Safari's clicked buttons)", async () => {
		const { opener, dialog, show, host } = setup();
		show();
		await until(() => expect(dialog()?.matches(":modal")).toBe(true));
		(host.querySelector("dialog button") as HTMLButtonElement).click();
		await until(() => expect(dialog()).toBeNull());
		expect(focused()).toBe(opener);
	});

	it("closes on a press on the backdrop, not on one inside", async () => {
		const { opener, dialog, isOpen, host } = setup();
		await open(opener, dialog);
		await userEvent.click(host.querySelector("h2") as HTMLElement);
		expect(isOpen()).toBe(true);
		await userEvent.click(dialog() as HTMLElement, {
			position: { x: 2, y: -20 },
			force: true,
		});
		await until(() => expect(isOpen()).toBe(false));
	});

	it("leaves an Escape that ends an IME composition alone", async () => {
		const { opener, dialog, isOpen, message } = setup();
		await open(opener, dialog);
		await until(() => expect(focused()).toBe(message()));
		keydown({ key: "Escape", isComposing: true, keyCode: 229 });
		expect(isOpen()).toBe(true);
	});

	it("closes on a close request from the platform (Android's back gesture)", async () => {
		const { opener, dialog, isOpen } = setup();
		await open(opener, dialog);
		dialog()?.dispatchEvent(new Event("cancel", { cancelable: true }));
		await until(() => expect(isOpen()).toBe(false));
	});
});
