import Check from "@lucide/solid/icons/check";
import ChevronDown from "@lucide/solid/icons/chevron-down";
import { createSignal, createUniqueId, For, Show, untrack } from "solid-js";
import { isImeKey } from "./behaviors/ime";
import { createLayer } from "./behaviors/layer";
import { rovingStep } from "./behaviors/roving";
import { createTypeahead } from "./behaviors/typeahead";

export type SelectOption<T extends string> = { value: T; label: string };

/**
 * The APG select-only combobox: a trigger `<button role="combobox">` showing the chosen label, and
 * a listbox in a `popover` below it (above when there is no room below), as wide as the trigger.
 * Focus stays on the trigger; the highlighted option is its `aria-activedescendant`.
 *
 * Closed: Down, Up, Enter or Space open it on the chosen option, Home and End on the first and
 * last, a letter on the next option starting with it. Open: Up/Down, Home/End and PageUp/PageDown
 * move (the ends do not wrap), letters jump, Enter, Space or Alt+Up pick and close, Escape or Tab
 * close without picking, as the native select does. A press outside closes it.
 */
export default function Select<T extends string>(props: {
	value: T;
	options: readonly SelectOption<T>[];
	onChange: (value: T) => void;
	/** Accessible name; there is no visible label. */
	label: string;
	disabled?: boolean;
}) {
	const listId = createUniqueId();
	const optionId = (index: number) => `${listId}-${index}`;
	const selectedIndex = () =>
		props.options.findIndex((option) => option.value === props.value);

	const [open, setOpen] = createSignal(false);
	const [highlight, setHighlight] = createSignal(-1);
	const [button, setButton] = createSignal<HTMLButtonElement>();
	const [panel, setPanel] = createSignal<HTMLElement>();
	const typeahead = createTypeahead();

	const move = (index: number) => {
		setHighlight(index);
		// keep it in view in a list that scrolls (`block: nearest` leaves a visible one be)
		queueMicrotask(() =>
			document
				.getElementById(optionId(index))
				?.scrollIntoView({ block: "nearest" }),
		);
	};
	const show = (at: number) => {
		if (props.disabled) return;
		typeahead.reset();
		setOpen(true);
		move(at);
	};
	const hide = () => {
		setOpen(false);
		setHighlight(-1);
	};
	const pick = (index: number) => {
		const option = props.options[index];
		hide();
		if (option && option.value !== props.value) props.onChange(option.value);
	};

	const layer = createLayer({
		open,
		panel,
		anchor: button,
		source: button,
		// 8px below, as wide as the trigger, kept 8px inside the viewport
		position: () => ({
			placement: "bottom-start",
			gutter: 8,
			padding: 8,
			sameWidth: true,
		}),
		inside: () => [button()],
		onEscape: hide,
		onOutside: hide,
	});

	/**
	 * Set by an Enter or Space the keys handled: some engines still turn a Space whose keydown was
	 * prevented into a click on keyup, which would toggle the list straight back.
	 */
	let keyClick = false;

	const onKeyDown = (event: KeyboardEvent) => {
		if (isImeKey(event)) return;
		if (event.key === " " || event.key === "Enter") {
			keyClick = true;
			setTimeout(() => {
				keyClick = false;
			}, 300);
		}
		const disabled = props.options.map(() => false);
		const labels = props.options.map((option) => option.label);
		if (!untrack(open)) {
			const current = Math.max(selectedIndex(), 0);
			if (
				event.key === "ArrowDown" ||
				event.key === "ArrowUp" ||
				event.key === "Enter" ||
				event.key === " "
			) {
				event.preventDefault();
				show(current);
			} else if (event.key === "Home" || event.key === "End") {
				event.preventDefault();
				show(rovingStep(event.key, -1, disabled) ?? current);
			} else {
				const match = typeahead.key(event, labels, selectedIndex(), disabled);
				if (match !== undefined) {
					event.preventDefault();
					show(match >= 0 ? match : current);
				}
			}
			return;
		}
		const index = untrack(highlight);
		if (event.key === "ArrowUp" && event.altKey) {
			event.preventDefault();
			pick(index);
			return;
		}
		const step = rovingStep(event.key, index, disabled, { wrap: false });
		if (step !== undefined) {
			event.preventDefault();
			move(step);
			return;
		}
		if (
			event.key === "Enter" ||
			(event.key === " " && !typeahead.pending(event.timeStamp))
		) {
			event.preventDefault();
			pick(index);
			return;
		}
		if (event.key === "Tab") {
			hide();
			return;
		}
		const match = typeahead.key(event, labels, index, disabled);
		if (match !== undefined) {
			event.preventDefault();
			if (match >= 0) move(match);
		}
	};

	return (
		// a block around the trigger and its list, as the rows it sits in were laid out with
		<div>
			{/* Same h-11 as Button, so they line up in a row without any alignment tricks. */}
			<button
				ref={setButton}
				type="button"
				role="combobox"
				aria-label={props.label}
				aria-haspopup="listbox"
				aria-expanded={open() ? "true" : "false"}
				aria-controls={open() ? listId : undefined}
				aria-activedescendant={
					open() && highlight() >= 0 ? optionId(highlight()) : undefined
				}
				disabled={props.disabled}
				class="inline-flex h-11 cursor-pointer items-center gap-2 rounded-md border border-rule-strong bg-paper pr-3 pl-3 font-sans text-base font-medium text-ink shadow-sm transition-colors hover:enabled:bg-wash disabled:cursor-not-allowed disabled:opacity-45"
				onClick={(event) => {
					if (keyClick && event.detail === 0) return;
					if (open()) hide();
					else show(Math.max(selectedIndex(), 0));
				}}
				onKeyDown={onKeyDown}
				onBlur={hide}
			>
				<span>{props.options[selectedIndex()]?.label}</span>
				<span class="text-muted" aria-hidden="true">
					<ChevronDown size={16} aria-hidden="true" />
				</span>
			</button>
			<Show when={layer.present()}>
				<div
					ref={setPanel}
					popover="manual"
					class="z-50 rounded-md border border-rule-strong bg-paper p-1 shadow-md"
					// a press in the list must not take focus from the trigger, which owns the keys
					onPointerDown={(event) => event.preventDefault()}
				>
					<div
						id={listId}
						role="listbox"
						aria-label={props.label}
						class="outline-none"
					>
						<For each={props.options}>
							{(option, index) => (
								// biome-ignore lint/a11y/useFocusableInteractive: focus stays on the combobox, which points here with aria-activedescendant (APG select-only combobox)
								// biome-ignore lint/a11y/useKeyWithClickEvents: the combobox owns the keys for every option
								<div
									id={optionId(index())}
									role="option"
									aria-selected={index() === selectedIndex() ? "true" : "false"}
									data-highlighted={index() === highlight() ? "" : undefined}
									class="flex h-11 cursor-pointer items-center justify-between gap-3 rounded px-3 font-sans text-base text-ink outline-none data-highlighted:bg-wash"
									onPointerMove={() => {
										if (highlight() !== index()) setHighlight(index());
									}}
									onClick={() => pick(index())}
								>
									<span>{option.label}</span>
									<Show when={index() === selectedIndex()}>
										<span aria-hidden="true">
											<Check size={16} aria-hidden="true" />
										</span>
									</Show>
								</div>
							)}
						</For>
					</div>
				</div>
			</Show>
		</div>
	);
}
