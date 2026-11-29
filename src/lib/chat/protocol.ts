/**
 * The contract between the chat dialog and the Worker's /api/chat routes. Both
 * sides import it, so the limits the browser trims to are the limits the Worker
 * enforces. No DOM or Worker types here: it compiles under both tsconfigs.
 */

export type Role = "user" | "assistant";
export type ChatMessage = { role: Role; content: string };

/** Most messages one request may carry; the browser drops the oldest turns first. */
export const MAX_MESSAGES = 20;
/** Longest single message, in characters; the input stops at this. */
export const MAX_MESSAGE_CHARS = 1000;
/** Longest conversation one request may carry, in characters. */
export const MAX_TOTAL_CHARS = 8000;

/** Request header carrying the session pass from POST /api/chat/session. */
export const PASS_HEADER = "X-Chat-Pass";

/**
 * Error codes in the Worker's JSON error bodies, `{ error, message }`:
 * - `pass`: missing, expired or foreign session pass; get a new one and retry once
 * - `turnstile`: the Turnstile token didn't verify
 * - `rate`: too many messages in the last minute
 * - `invalid`: the request broke the limits above
 * - `quota`: the day's free AI allowance is spent (resets 00:00 UTC)
 * - `unavailable`: the model failed for another reason
 */
export type ErrorCode =
	| "pass"
	| "turnstile"
	| "rate"
	| "invalid"
	| "quota"
	| "unavailable"
	| "not_found";

export type ErrorBody = { error: ErrorCode; message: string };

/** POST /api/chat/session: `{ token }` in, `{ pass, expires }` out (expires: epoch ms). */
export type SessionResponse = { pass: string; expires: number };

/**
 * The newest slice of a conversation that fits the limits: it ends on the latest
 * message and starts on a user turn, as the Worker requires.
 */
export function fitContext(messages: readonly ChatMessage[]): ChatMessage[] {
	const kept: ChatMessage[] = [];
	let total = 0;
	for (let i = messages.length - 1; i >= 0; i--) {
		const message = messages[i];
		if (!message) continue;
		if (kept.length === MAX_MESSAGES) break;
		if (total + message.content.length > MAX_TOTAL_CHARS) break;
		kept.unshift(message);
		total += message.content.length;
	}
	while (kept[0] && kept[0].role !== "user") kept.shift();
	return kept;
}

/** Why a conversation breaks the contract, or `null` if the Worker should accept it. */
export function checkMessages(value: unknown): string | null {
	if (!Array.isArray(value) || value.length === 0) return "No messages.";
	if (value.length > MAX_MESSAGES) return "Too many messages.";
	let total = 0;
	for (const [i, message] of value.entries()) {
		if (typeof message !== "object" || message === null) return "Bad message.";
		const { role, content } = message as Record<string, unknown>;
		if (role !== (i % 2 === 0 ? "user" : "assistant"))
			return "Messages must alternate, starting with the visitor.";
		if (typeof content !== "string" || content.trim() === "")
			return "Empty message.";
		if (content.length > MAX_MESSAGE_CHARS) return "Message too long.";
		total += content.length;
	}
	if (total > MAX_TOTAL_CHARS) return "Conversation too long.";
	if (value.length % 2 === 0) return "The last message must be the visitor's.";
	return null;
}
