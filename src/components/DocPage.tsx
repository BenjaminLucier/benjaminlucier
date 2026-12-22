import Sparkles from "@lucide/solid/icons/sparkles";
import type { JSX } from "@solidjs/web";
import { createSignal, Loading, lazy, Show } from "solid-js";
import ThemeToggle from "~/components/ThemeToggle";

const loadPanel = () => import("./chat/ChatPanel");
/** The chat loads on first open, so no page pays for it up front. */
const ChatPanel = lazy(loadPanel);

/**
 * A document page's bordered box. Top right carries the AI-chat trigger and
 * theme toggle; the chat replaces the whole document when open, and closing
 * brings the document back with focus on its trigger.
 */
export default function DocPage(props: {
	/** Show the document name as the page heading, as on the home README. */
	name?: boolean | undefined;
	/** GitHub-style file breadcrumb shown at the top, e.g. "README.md". */
	file?: string | undefined;
	children: JSX.Element;
}) {
	const [open, setOpen] = createSignal(false);
	const [opened, setOpened] = createSignal(false);
	let trigger: HTMLButtonElement | undefined;
	const titleId = "chat-title-inline";
	const descriptionId = "chat-description-inline";

	const openChat = () => {
		setOpened(true);
		setOpen(true);
	};
	const close = () => {
		setOpen(false);
		queueMicrotask(() => trigger?.focus());
	};

	const controls = (
		<div class="absolute -top-2 -right-1 z-10 flex items-center gap-0 sm:-top-6 sm:-right-6">
			<button
				ref={(el) => {
					trigger = el;
				}}
				type="button"
				aria-label="Ask about Ben (AI chat)"
				title="Ask about Ben"
				onClick={openChat}
				class="inline-flex size-11 cursor-pointer items-center justify-center text-muted hover:text-ink"
			>
				<Sparkles size={18} aria-hidden="true" />
			</button>
			<ThemeToggle />
		</div>
	);

	return (
		<article
			class={open() ? "relative font-sans text-base" : "readme relative"}
		>
			<Show
				when={open()}
				fallback={
					<>
						<Show when={props.file}>
							{(file) => (
								<div class="mb-4 pr-20 font-sans sm:pr-24">
									<p class="text-sm text-muted">
										<a
											href="/"
											class="text-link underline decoration-1 underline-offset-2 hover:text-link-hover hover:decoration-2"
										>
											benjaminlucier
										</a>{" "}
										/ <span class="font-semibold text-ink">{file()}</span>
									</p>
								</div>
							)}
						</Show>
						{controls}
						<Show when={props.name}>
							<div class="readme-title-row">
								<div>
									<h1>Benjamin Lucier</h1>
									<p class="mb-0 font-sans text-xs text-muted sm:text-sm">
										{"Using "}
										<a
											href="https://en.wikipedia.org/wiki/Logos"
											target="_blank"
											rel="noopener noreferrer"
											class="italic text-muted no-underline hover:text-link"
										>
											Logos
										</a>{" "}
										to turn Chaos into Order
									</p>
								</div>
							</div>
						</Show>
						{props.children}
					</>
				}
			>
				<Show when={opened()}>
					<div class="flex h-[calc(100dvh-9rem)] max-h-[48rem] min-h-[22rem] flex-col sm:h-[calc(100dvh-8rem)] sm:min-h-[28rem]">
						<Loading
							fallback={
								<p class="m-auto text-base text-muted" role="status">
									Loading…
								</p>
							}
						>
							<ChatPanel
								titleId={titleId}
								descriptionId={descriptionId}
								onClose={close}
							/>
						</Loading>
					</div>
				</Show>
			</Show>
		</article>
	);
}
