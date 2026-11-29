/**
 * The conversation and the talking to /api/chat. Module state is safe here only
 * because nothing imports this file except the lazily loaded ChatPanel, which
 * never renders on the server; it also means a reply keeps streaming while the
 * dialog is closed. The browser owns the conversation: it sends the whole
 * (trimmed) history with each message, and keeps it in sessionStorage so it
 * survives page navigation within the tab.
 */
import { createSignal } from "solid-js";
import {
	type ChatMessage,
	type ErrorBody,
	type ErrorCode,
	fitContext,
	PASS_HEADER,
	type Role,
	type SessionResponse,
} from "~/lib/chat/protocol";
import { site } from "~/lib/site";
import { smoothText } from "./smooth-text";
import { getToken } from "./turnstile";

export type Entry = {
	id: number;
	role: Role;
	content: string;
	/** A visitor message that got no reply; left out of what's sent next. */
	failed?: boolean;
};

export type Notice = {
	code: ErrorCode | "network";
	text: string;
	/** Offer to resend the failed message. */
	retry: boolean;
};

const STORAGE_KEY = "chat-history";

function load(): Entry[] {
	try {
		const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "[]");
		// An unanswered message can't be retried once its notice is gone.
		return Array.isArray(saved) ? saved.filter((e: Entry) => !e.failed) : [];
	} catch {
		return [];
	}
}

/**
 * The source of truth. Solid 2 signal reads lag writes until the next microtask,
 * and send() reads right after writing, so it works on these plain values and
 * the signals only drive rendering.
 */
let current: Entry[] = load();
let sending = false;

const [entries, setEntries] = createSignal<Entry[]>(current);
const [busy, setBusy] = createSignal(false);
const [notice, setNotice] = createSignal<Notice | null>(null);

export { busy, entries, notice };

let nextId = Math.max(0, ...current.map((e) => e.id)) + 1;
let pass: SessionResponse | null = null;
let controller: AbortController | null = null;
/** Where an interactive Turnstile challenge shows, set by the panel. */
let challengeHost: HTMLElement | undefined;
export const setChallengeHost = (el: HTMLElement | undefined) => {
	challengeHost = el;
};

function save(list: Entry[]) {
	try {
		sessionStorage.setItem(STORAGE_KEY, JSON.stringify(list));
	} catch {
		// Private mode or a full quota: the chat still works, just isn't kept.
	}
}

function update(fn: (list: Entry[]) => Entry[], persist = true) {
	current = fn(current);
	setEntries(current);
	if (persist) save(current);
}

function setSending(value: boolean) {
	sending = value;
	setBusy(value);
}

/**
 * What the Worker accepts: no failed or empty turns, roles alternating, then the
 * newest slice that fits the limits.
 */
function toContext(list: Entry[]): ChatMessage[] {
	const messages: ChatMessage[] = [];
	for (const { role, content, failed } of list) {
		if (failed || !content.trim()) continue;
		// Two in a row (a reply that never came): keep only the later one.
		if (messages.at(-1)?.role === role) messages.pop();
		messages.push({ role, content });
	}
	return fitContext(messages);
}

class ChatError extends Error {
	constructor(
		readonly code: Notice["code"],
		message: string,
	) {
		super(message);
	}
}

const MESSAGES: Partial<Record<Notice["code"], string>> = {
	quota: `Ben's chatbot has used up today's free allowance. Email him at ${site.email}, or try again after midnight UTC.`,
	turnstile: "Couldn't confirm you're a person. Try again.",
	unavailable: "The model didn't answer. Try again in a moment.",
	network: "Couldn't reach the chatbot. Check your connection and try again.",
};

async function errorOf(response: Response): Promise<ChatError> {
	const body = (await response.json().catch(() => null)) as ErrorBody | null;
	return new ChatError(
		body?.error ?? "unavailable",
		body?.message ?? "Something went wrong.",
	);
}

/** A session pass, from a Turnstile check when there's no fresh one. */
async function getPass(signal: AbortSignal): Promise<string> {
	// A minute of slack, so a pass doesn't expire between here and the Worker.
	if (pass && pass.expires - Date.now() > 60_000) return pass.pass;
	if (!challengeHost) throw new ChatError("turnstile", "No challenge host.");
	const token = await getToken(challengeHost).catch(() => {
		throw new ChatError("turnstile", "Turnstile failed.");
	});
	const response = await fetch("/api/chat/session", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ token }),
		signal,
	});
	if (!response.ok) throw await errorOf(response);
	pass = (await response.json()) as SessionResponse;
	return pass.pass;
}

async function request(messages: ChatMessage[], signal: AbortSignal) {
	const post = async () =>
		fetch("/api/chat", {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				[PASS_HEADER]: await getPass(signal),
			},
			body: JSON.stringify({ messages }),
			signal,
		});
	let response = await post();
	// The pass expired or the visitor's IP changed: one fresh check, then retry.
	if (response.status === 401) {
		pass = null;
		response = await post();
	}
	if (!response.ok || !response.body) throw await errorOf(response);
	return response.body;
}

export async function send(text: string) {
	const content = text.trim();
	if (!content || sending) return;
	const userId = nextId++;
	const replyId = nextId++;
	update((list) => [
		...list,
		{ id: userId, role: "user", content },
		{ id: replyId, role: "assistant", content: "" },
	]);
	setNotice(null);
	setSending(true);
	controller = new AbortController();
	const { signal } = controller;
	// Not saved per frame; once at the end.
	const smooth = smoothText(
		(text) =>
			update(
				(list) =>
					list.map((e) => (e.id === replyId ? { ...e, content: text } : e)),
				false,
			),
		signal,
	);

	try {
		const body = await request(
			toContext(current.filter((e) => e.id !== replyId)),
			signal,
		);
		const reader = body.pipeThrough(new TextDecoderStream()).getReader();
		let reply = "";
		for (;;) {
			const { done, value } = await reader.read();
			if (done) break;
			reply += value;
			smooth.push(value);
		}
		if (!reply.trim()) throw new ChatError("unavailable", "Empty reply.");
		// Stay busy until the reveal catches up, so the next send waits for it.
		await smooth.end();
		if (signal.aborted) return;
		save(current);
	} catch (error) {
		if (signal.aborted) return;
		// Keep whatever arrived before the failure, all of it, right away.
		smooth.flush();
		const code =
			error instanceof ChatError
				? error.code
				: error instanceof TypeError
					? "network"
					: "unavailable";
		const serverText = error instanceof ChatError ? error.message : "";
		update((list) =>
			list
				.filter((e) => e.id !== replyId || e.content.trim())
				.map((e) => (e.id === userId ? { ...e, failed: true } : e)),
		);
		setNotice({
			code,
			text: MESSAGES[code] ?? (serverText || "Something went wrong."),
			retry: code !== "quota" && code !== "invalid",
		});
	} finally {
		if (!signal.aborted) setSending(false);
	}
}

/** Resends the latest failed message, removing its failed copy. */
export function retry() {
	const failed = current.findLast((e) => e.failed);
	if (!failed) return;
	update((list) => list.filter((e) => e.id !== failed.id));
	void send(failed.content);
}

/** Starts over, stopping any reply that's still streaming. */
export function reset() {
	controller?.abort();
	controller = null;
	setSending(false);
	setNotice(null);
	update(() => []);
}
