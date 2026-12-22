import Check from "@lucide/solid/icons/check";
import Copy from "@lucide/solid/icons/copy";
import { createSignal, onCleanup, Show } from "solid-js";

function useCopied() {
	const [copied, setCopied] = createSignal(false);
	let timer: ReturnType<typeof setTimeout> | undefined;
	onCleanup(() => clearTimeout(timer));
	const copy = async (text: string) => {
		try {
			await navigator.clipboard.writeText(text);
		} catch {
			return;
		}
		setCopied(true);
		clearTimeout(timer);
		timer = setTimeout(() => setCopied(false), 1500);
	};
	return { copied, copy };
}

/** A fixed-width command chip with a copy icon inside; a click copies the whole command. */
export default function CopyCommand(props: { command: string }) {
	const { copied, copy } = useCopied();
	return (
		<button
			type="button"
			title="Copy"
			aria-label={copied() ? "Copied" : `Copy: ${props.command}`}
			onClick={() => void copy(props.command)}
			class="copy-command"
		>
			<code>{props.command}</code>
			<Show when={copied()} fallback={<Copy size={14} aria-hidden="true" />}>
				<Check size={14} aria-hidden="true" class="text-ctp-green" />
			</Show>
		</button>
	);
}

/** An icon-only copy button for a code block. */
export function CopyIconButton(props: { text: string; class?: string }) {
	const { copied, copy } = useCopied();
	return (
		<button
			type="button"
			title="Copy"
			aria-label={copied() ? "Copied" : "Copy code"}
			onClick={() => void copy(props.text)}
			class={`inline-flex size-8 cursor-pointer items-center justify-center rounded-md border border-rule bg-paper text-muted hover:text-ink ${props.class ?? ""}`}
		>
			<Show when={copied()} fallback={<Copy size={16} aria-hidden="true" />}>
				<Check size={16} aria-hidden="true" class="text-ctp-green" />
			</Show>
		</button>
	);
}
