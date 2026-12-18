import Check from "@lucide/solid/icons/check";
import type { JSX } from "@solidjs/web";
import { Show } from "solid-js";

/**
 * A native checkbox in a label: the input is visually hidden and drawn as the box beside it, so
 * Space, a click on the text, forms and screen readers all work as the platform has them.
 * Controlled: `onChange` reports the new state, and `checked` shows what the owner kept.
 */
export default function Checkbox(props: {
	checked: boolean;
	onChange: (checked: boolean) => void;
	disabled?: boolean;
	name?: string;
	required?: boolean;
	children: JSX.Element;
}) {
	return (
		<label class="group flex min-h-11 cursor-pointer items-center gap-2 font-sans text-base text-ink has-disabled:cursor-not-allowed has-disabled:opacity-45">
			<input
				type="checkbox"
				class="peer sr-only"
				checked={props.checked}
				disabled={props.disabled}
				name={props.name}
				required={props.required}
				onChange={(event) => props.onChange(event.currentTarget.checked)}
			/>
			<span
				aria-hidden="true"
				class="flex size-5 items-center justify-center rounded border border-rule-strong bg-paper text-paper transition-colors peer-checked:border-link peer-checked:bg-link peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-link"
			>
				<Show when={props.checked}>
					<span>
						<Check size={14} stroke-width={3} aria-hidden="true" />
					</span>
				</Show>
			</span>
			<span class="cursor-[inherit]">{props.children}</span>
		</label>
	);
}
