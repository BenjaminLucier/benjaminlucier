/** The parts of a `KeyboardEvent` that tell an IME keystroke apart. */
export interface ImeKeyEvent {
	isComposing: boolean;
	keyCode: number;
}

/**
 * True when a key press belongs to an input method (Japanese, Chinese, Korean...) composition,
 * so Enter there picks a candidate instead of submitting or committing. Check it before acting
 * on Enter in any field that accepts typed text. `isComposing` alone is not enough: Safari sends
 * the Enter that ends a composition after `compositionend`, with `isComposing` false and the
 * legacy `keyCode` 229 ("being processed by an IME").
 */
export function isImeEnter(event: ImeKeyEvent): boolean {
	return event.isComposing || event.keyCode === 229;
}

/**
 * True for any key press that belongs to a composition, not only Enter: every key of it goes to
 * the input method, so a shortcut must never see one.
 */
export const isImeKey = isImeEnter;
