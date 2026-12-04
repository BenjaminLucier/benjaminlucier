import ArrowUp from "@lucide/solid/icons/arrow-up";
import RotateCcw from "@lucide/solid/icons/rotate-ccw";
import X from "@lucide/solid/icons/x";
import { createEffect, createSignal, For, onSettled, Show } from "solid-js";
import { isImeEnter } from "~/components/ui/behaviors/ime";
import { MAX_MESSAGE_CHARS } from "~/lib/chat/protocol";
import {
	busy,
	type Entry,
	entries,
	notice,
	reset,
	retry,
	send,
	setChallengeHost,
} from "./chat-state";
import { loadTurnstile } from "./turnstile";

/**
 * Where the browser sizes a field to its content (`field-sizing`), the message box
 * grows by itself between its min and max heights; elsewhere `fitHeight` measures it
 * on each change, the fallback.
 */
const GROWS =
	typeof CSS !== "undefined" && CSS.supports("field-sizing", "content");

/** Sets a textarea's height to its content's, borders included; max-height still caps it. */
function fitHeight(el: HTMLTextAreaElement) {
	el.style.height = "auto";
	el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`;
}

const STARTERS = [
	"What is Ben building right now?",
	"What has he done with ML in production?",
	"Which stack does he reach for?",
	"What does he do outside of work?",
];

/** Splits text into plain runs and URLs, so links in replies are clickable. */
function linkify(text: string): (string | { url: string })[] {
	const parts: (string | { url: string })[] = [];
	let last = 0;
	for (const match of text.matchAll(/https?:\/\/[^\s<>()]+/g)) {
		// Sentence punctuation right after a URL isn't part of it.
		const url = match[0].replace(/[.,;:!?'"]+$/, "");
		if (match.index > last) parts.push(text.slice(last, match.index));
		parts.push({ url });
		last = match.index + url.length;
	}
	if (last < text.length) parts.push(text.slice(last));
	return parts;
}

function Bubble(props: { entry: Entry }) {
	const mine = () => props.entry.role === "user";
	return (
		<li class={["flex", mine() ? "justify-end" : "justify-start"]}>
			<div
				class={[
					"max-w-[85%] rounded-2xl px-4 py-2.5 text-base leading-relaxed break-words whitespace-pre-wrap sm:max-w-[75%]",
					mine()
						? "rounded-br-md bg-ink text-paper"
						: "rounded-bl-md border border-rule bg-wash text-ink",
					{ "opacity-60": !!props.entry.failed },
				]}
			>
				<For each={linkify(props.entry.content)}>
					{(part) =>
						typeof part === "string" ? (
							part
						) : (
							<a
								href={part.url}
								target="_blank"
								rel="noopener noreferrer"
								class={mine() ? "text-paper underline" : "underline"}
							>
								{part.url.replace(/^https?:\/\//, "")}
							</a>
						)
					}
				</For>
			</div>
		</li>
	);
}

function Typing() {
	return (
		<li class="flex justify-start" role="status" aria-label="Typing">
			<div class="flex gap-1 rounded-2xl rounded-bl-md border border-rule bg-wash px-4 py-3.5">
				<For each={[0, 150, 300]}>
					{(delay) => (
						<span
							class="size-2 rounded-full bg-muted motion-safe:animate-bounce motion-reduce:animate-pulse"
							style={{ "animation-delay": `${delay}ms` }}
						/>
					)}
				</For>
			</div>
		</li>
	);
}

/**
 * The chat: messages, starters, errors and the input. Loaded on first open, inside the
 * dialog `ChatButton` owns, which it names (`titleId`), describes (`descriptionId`) and closes.
 */
export default function ChatPanel(props: {
	titleId: string;
	descriptionId: string;
	onClose: () => void;
}) {
	const [draft, setDraft] = createSignal("");
	let scroller: HTMLDivElement | undefined;
	let textarea: HTMLTextAreaElement | undefined;
	/** Follow new text down unless the visitor has scrolled up to read. */
	let pinned = true;

	const visible = () =>
		entries().filter((e) => e.role === "user" || e.content !== "");
	const waiting = () => {
		const last = entries().at(-1);
		return busy() && last?.role === "assistant" && last.content === "";
	};

	const submit = (text = draft()) => {
		if (!text.trim() || busy()) return;
		pinned = true;
		setDraft("");
		void send(text);
		textarea?.focus();
	};

	onSettled(() => {
		// Fetch Turnstile now, so the first message doesn't wait for the script.
		loadTurnstile().catch(() => {});
		textarea?.focus();
		if (scroller) scroller.scrollTop = scroller.scrollHeight;
		return () => setChallengeHost(undefined);
	});

	// Sent or typed, the box fits what is left in it.
	createEffect(draft, () => {
		if (!GROWS && textarea) fitHeight(textarea);
	});

	createEffect(
		() => [entries(), waiting(), notice()],
		() => {
			if (pinned && scroller) scroller.scrollTop = scroller.scrollHeight;
		},
	);

	return (
		<>
			<header class="border-b border-rule pt-[env(safe-area-inset-top)]">
				<div class="mx-auto flex h-14 max-w-[44rem] items-center gap-1 px-2">
					<button
						type="button"
						aria-label="Close chat"
						onClick={() => props.onClose()}
						class="inline-flex size-11 cursor-pointer items-center justify-center text-muted hover:text-ink"
					>
						<X size={20} aria-hidden="true" />
					</button>
					<div class="flex-1 text-center">
						<h2 id={props.titleId} class="text-base font-bold text-ink">
							Ask about Ben
						</h2>
						<p id={props.descriptionId} class="text-xs text-muted">
							An AI assistant. It can be wrong.
						</p>
					</div>
					<button
						type="button"
						aria-label="Start a new chat"
						title="New chat"
						disabled={entries().length === 0}
						onClick={() => {
							reset();
							textarea?.focus();
						}}
						class="inline-flex size-11 cursor-pointer items-center justify-center text-muted hover:enabled:text-ink disabled:cursor-default disabled:opacity-0"
					>
						<RotateCcw size={18} aria-hidden="true" />
					</button>
				</div>
			</header>

			<div
				ref={(el) => {
					scroller = el;
				}}
				onScroll={(event) => {
					const el = event.currentTarget;
					pinned = el.scrollHeight - el.scrollTop - el.clientHeight < 48;
				}}
				class="flex-1 overflow-y-auto overscroll-contain"
			>
				<div class="mx-auto flex min-h-full max-w-[44rem] flex-col px-4 py-5">
					<Show when={visible().length === 0}>
						<div class="my-auto flex flex-col items-center gap-5 py-6 text-center">
							<p class="max-w-sm text-base text-muted">
								Ask anything about Ben's work, projects, experience or stack.
								Answers come from his site and CV.
							</p>
							<ul class="flex max-w-md flex-wrap justify-center gap-2">
								<For each={STARTERS}>
									{(starter) => (
										<li>
											<button
												type="button"
												onClick={() => submit(starter)}
												class="cursor-pointer rounded-full border border-rule bg-wash px-3.5 py-2 text-sm text-ink transition-colors hover:border-rule-strong"
											>
												{starter}
											</button>
										</li>
									)}
								</For>
							</ul>
						</div>
					</Show>

					<ol class="flex flex-col gap-2" aria-live="polite">
						<For each={visible()}>{(entry) => <Bubble entry={entry} />}</For>
						<Show when={waiting()}>
							<Typing />
						</Show>
					</ol>

					<Show when={notice()}>
						{(n) => (
							<div
								role="alert"
								class="mt-4 flex flex-col items-center gap-2 text-center text-sm text-muted"
							>
								<p class="max-w-sm">{n().text}</p>
								<Show when={n().retry}>
									<button
										type="button"
										onClick={retry}
										class="cursor-pointer rounded-full border border-rule-strong px-3.5 py-1.5 text-sm font-medium text-ink hover:bg-wash"
									>
										Try again
									</button>
								</Show>
							</div>
						)}
					</Show>
				</div>
			</div>

			<footer class="border-t border-rule bg-paper pb-[max(0.75rem,env(safe-area-inset-bottom))]">
				{/* An interactive Turnstile challenge, when one is needed, shows here. */}
				<div
					ref={(el) => setChallengeHost(el)}
					class="mx-auto flex max-w-[44rem] justify-center empty:hidden [&:has(iframe)]:pt-3"
				/>
				<form
					class="mx-auto flex max-w-[44rem] items-end gap-2 px-4 pt-3"
					onSubmit={(event) => {
						event.preventDefault();
						submit();
					}}
				>
					<div class="flex-1">
						<textarea
							ref={(el) => {
								textarea = el;
							}}
							value={draft()}
							onInput={(event) => {
								setDraft(event.currentTarget.value);
							}}
							aria-label="Message"
							placeholder="Ask about Ben…"
							rows={1}
							maxlength={MAX_MESSAGE_CHARS}
							onKeyDown={(event) => {
								// Enter sends, Shift+Enter is a new line; leave IME composition alone.
								if (
									event.key === "Enter" &&
									!event.shiftKey &&
									!isImeEnter(event)
								) {
									event.preventDefault();
									submit();
								}
							}}
							// text-base (16px) keeps iOS Safari from zooming in on focus.
							class="block max-h-40 min-h-11 w-full resize-none field-sizing-content rounded-[1.375rem] border border-rule bg-wash px-4 py-2.5 text-base leading-normal text-ink placeholder:text-faint focus:border-rule-strong focus:outline-none"
						/>
					</div>
					<button
						type="submit"
						aria-label="Send"
						disabled={!draft().trim() || busy()}
						class="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-ink text-paper transition-opacity hover:enabled:opacity-85 disabled:cursor-not-allowed disabled:opacity-30"
					>
						<ArrowUp size={20} aria-hidden="true" />
					</button>
				</form>
			</footer>
		</>
	);
}
