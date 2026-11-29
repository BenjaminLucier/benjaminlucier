import { Dialog } from "@kobalte/core/dialog";
import Sparkles from "@lucide/solid/icons/sparkles";
import { Loading, lazy } from "solid-js";

const loadPanel = () => import("./ChatPanel");
/** The chat itself (and Turnstile) loads on first open, so no page pays for it. */
const ChatPanel = lazy(loadPanel);

/**
 * From tablet width up, an icon button in the site bar. On phones the bar has
 * room for one icon each side of the centred name, so the chat gets a floating
 * button in the bottom-right corner instead, like a messaging app.
 */
const triggers = {
	bar: "hidden size-11 cursor-pointer items-center justify-center text-muted hover:text-ink md:inline-flex",
	floating:
		"fixed right-[max(1rem,env(safe-area-inset-right))] bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 inline-flex size-14 cursor-pointer items-center justify-center rounded-full border border-ink bg-ink text-paper shadow-lg transition-opacity hover:opacity-85 active:translate-y-px md:hidden",
};

/**
 * A button that opens the full-screen chat. The two placements are separate
 * dialogs, but the conversation lives in one module (chat-state.ts), so both
 * show the same one.
 */
export default function ChatButton(props: {
	placement: keyof typeof triggers;
}) {
	return (
		<Dialog>
			<Dialog.Trigger
				aria-label="Ask about Ben (AI chat)"
				title="Ask about Ben"
				// Start fetching the panel as soon as it's likely to be wanted.
				onPointerEnter={loadPanel}
				onFocus={loadPanel}
				class={triggers[props.placement]}
			>
				<Sparkles
					size={props.placement === "floating" ? 24 : 18}
					aria-hidden="true"
				/>
			</Dialog.Trigger>
			<Dialog.Portal>
				<Dialog.Content class="chat-dialog fixed inset-0 z-50 flex h-dvh flex-col bg-paper font-sans outline-none">
					<Loading
						fallback={
							<p class="m-auto text-base text-muted" role="status">
								Loading…
							</p>
						}
					>
						<ChatPanel />
					</Loading>
				</Dialog.Content>
			</Dialog.Portal>
		</Dialog>
	);
}
