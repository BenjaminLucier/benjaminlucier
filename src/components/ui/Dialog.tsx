import type { JSX } from "@solidjs/web";
import { createEffect, createSignal, Show, untrack } from "solid-js";
import { useDismiss } from "./behaviors/dismiss";
import { focusInto, restoreFocus } from "./behaviors/focus";
import { createPresence } from "./behaviors/presence";
import { lockScroll } from "./behaviors/scroll-lock";

export interface DialogProps {
	open: boolean;
	/** Called when the user dismisses it (Escape, or a press on the backdrop); the owner closes it. */
	onClose: () => void;
	/** The id of its title, which names it. */
	labelledBy: string;
	/** The id of the text that describes it. */
	describedBy?: string | undefined;
	/** Where focus goes on open, when it is there; else the first tabbable element inside. */
	initialFocus?:
		| ((dialog: HTMLDialogElement) => HTMLElement | null | undefined)
		| undefined;
	/**
	 * Where focus goes back to on close: the button that opened it. Safari doesn't focus a button
	 * on click, so where focus was when it opened is not always that button. Default: that.
	 */
	opener?: (() => HTMLElement | undefined) | undefined;
	/** Style its enter on `data-open` and its exit on `data-closing`; it stays until the exit ends. */
	class?: string | undefined;
	children?: JSX.Element;
}

/**
 * A modal (the APG dialog pattern): a native `<dialog>` opened with `showModal()`, so the platform
 * puts it in the top layer, makes the rest of the page `inert` (no focus, no pointer, hidden from
 * screen readers) and keeps Tab inside it. On top of that: Escape and a press on the backdrop
 * close it through the kit's layer stack; focus goes in on open and back to the opener on close;
 * the page behind does not scroll; and it animates out as well as in (`presence`). Children exist
 * only while it is open, so their state starts fresh each time.
 */
export default function Dialog(props: DialogProps) {
	const [dialog, setDialog] = createSignal<HTMLDialogElement>();
	const open = () => props.open;
	const presence = createPresence(open, dialog);

	useDismiss(open, {
		// the backdrop is the dialog element itself: a press counts as inside only within its box
		contains: (target, event) => {
			const el = dialog();
			if (!el) return false;
			if (target !== el) return el.contains(target);
			if (!event) return true;
			const box = el.getBoundingClientRect();
			return (
				event.clientX >= box.left &&
				event.clientX <= box.right &&
				event.clientY >= box.top &&
				event.clientY <= box.bottom
			);
		},
		onEscape: () => props.onClose(),
		onOutside: () => props.onClose(),
	});

	createEffect(
		() => (presence.present() ? dialog() : undefined),
		(el) => {
			if (!el) return;
			const active = document.activeElement;
			const opener =
				untrack(() => props.opener?.()) ??
				(active instanceof HTMLElement && active !== document.body
					? active
					: undefined);
			if (!el.open) el.showModal();
			const unlock = lockScroll();
			const cancelFocus = focusInto(el, () =>
				untrack(() => props.initialFocus?.(el)),
			);
			return () => {
				cancelFocus();
				unlock();
				if (el.open) el.close();
				// back to the opener once the page is no longer inert, which WebKit settles only
				// after the dialog has left the DOM
				queueMicrotask(() => restoreFocus(opener, el));
			};
		},
	);

	return (
		<Show when={presence.present()}>
			<dialog
				ref={setDialog}
				aria-labelledby={props.labelledBy}
				aria-describedby={props.describedBy}
				class={props.class}
				// Escape reaches the layer stack first, which closes through `onClose`; a close
				// request from elsewhere (Android's back gesture) lands here, and closes it the same way
				onCancel={(event) => {
					event.preventDefault();
					props.onClose();
				}}
			>
				{props.children}
			</dialog>
		</Show>
	);
}
