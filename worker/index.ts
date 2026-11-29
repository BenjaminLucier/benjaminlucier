/**
 * The site's only Worker code. wrangler.jsonc sends /api/* here and serves every
 * other path straight from the prerendered assets, so the pages never wait on it.
 *
 * POST /api/chat/session  { token } → { pass, expires }   checks Turnstile once
 * POST /api/chat          { messages } + X-Chat-Pass → text stream of the reply
 */

import {
	checkMessages,
	type ErrorBody,
	type ErrorCode,
	PASS_HEADER,
	type SessionResponse,
} from "../src/lib/chat/protocol.ts";
import { checkPass, issuePass } from "./pass.ts";
import { sseToText } from "./stream.ts";
import { SYSTEM_PROMPT } from "./system-prompt.ts";

/**
 * The model behind the chat. Per reply (~2.5k prompt + ~250 reply tokens) it costs
 * roughly 30 neurons, so the free 10,000 a day cover about 300 replies. See
 * https://developers.cloudflare.com/workers-ai/platform/pricing/ before changing it.
 */
const MODEL = "@cf/google/gemma-4-26b-a4b-it";
/** Caps the reply length, and with it the cost of each one. */
const MAX_TOKENS = 400;
/** Bigger bodies can't pass the message limits, so don't bother parsing them. */
const MAX_BODY_BYTES = 16 * 1024;

const json = (body: unknown, status = 200) =>
	Response.json(body, {
		status,
		headers: { "Cache-Control": "no-store" },
	});

const fail = (status: number, error: ErrorCode, message: string) =>
	json({ error, message } satisfies ErrorBody, status);

/** The visitor's IP, as Cloudflare saw it ("local" under `wrangler dev`). */
const ipOf = (request: Request) =>
	request.headers.get("CF-Connecting-IP") ?? "local";

/**
 * Browsers send Origin on cross-site POSTs; refusing foreign ones keeps other
 * sites from spending the quota through visitors' browsers. Requests without it
 * (curl) still need a pass, which needs Turnstile.
 */
const sameOrigin = (request: Request) => {
	const origin = request.headers.get("Origin");
	return !origin || origin === new URL(request.url).origin;
};

async function readJson(request: Request): Promise<unknown> {
	const text = await request.text();
	if (text.length > MAX_BODY_BYTES) return undefined;
	try {
		return JSON.parse(text);
	} catch {
		return undefined;
	}
}

async function session(request: Request, env: Env): Promise<Response> {
	const body = (await readJson(request)) as { token?: unknown } | undefined;
	const token = body?.token;
	if (typeof token !== "string" || token.length > 4096)
		return fail(400, "invalid", "Missing Turnstile token.");

	const ip = ipOf(request);
	const form = new FormData();
	form.append("secret", env.TURNSTILE_SECRET);
	form.append("response", token);
	if (ip !== "local") form.append("remoteip", ip);
	const verdict = await fetch(
		"https://challenges.cloudflare.com/turnstile/v0/siteverify",
		{ method: "POST", body: form },
	)
		.then((r) => r.json<{ success?: boolean }>())
		.catch(() => ({ success: false }));
	if (!verdict.success)
		return fail(403, "turnstile", "The bot check didn't pass. Try again.");

	return json(
		(await issuePass(env.CHAT_HMAC_KEY, ip)) satisfies SessionResponse,
	);
}

async function chat(request: Request, env: Env): Promise<Response> {
	const ip = ipOf(request);
	if (
		!(await checkPass(env.CHAT_HMAC_KEY, ip, request.headers.get(PASS_HEADER)))
	)
		return fail(401, "pass", "The chat session expired.");

	const { success } = await env.CHAT_LIMIT.limit({ key: ip });
	if (!success)
		return fail(
			429,
			"rate",
			"That's a lot of questions at once. Wait a minute and try again.",
		);

	const body = (await readJson(request)) as { messages?: unknown } | undefined;
	const problem = checkMessages(body?.messages);
	if (problem) return fail(400, "invalid", problem);
	const messages = body?.messages as {
		role: "user" | "assistant";
		content: string;
	}[];

	try {
		const stream = await env.AI.run(MODEL, {
			messages: [
				{ role: "system", content: SYSTEM_PROMPT },
				...messages.map(({ role, content }) => ({ role, content })),
			],
			max_tokens: MAX_TOKENS,
			stream: true,
			// Gemma 4 thinks before answering by default; those tokens are billed
			// and add nothing to short answers about Ben.
			chat_template_kwargs: { enable_thinking: false },
		});
		return new Response(sseToText(stream), {
			headers: {
				"Content-Type": "text/plain; charset=utf-8",
				"Cache-Control": "no-store",
				"X-Content-Type-Options": "nosniff",
			},
		});
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error);
		console.error("Workers AI failed:", message);
		// 4006 is the Free plan's daily neuron allowance running out.
		if (/4006|daily free allocation|neurons/i.test(message))
			return fail(
				503,
				"quota",
				"The chatbot has used up today's free allowance.",
			);
		return fail(502, "unavailable", "The model didn't answer.");
	}
}

export default {
	async fetch(request, env): Promise<Response> {
		const { pathname } = new URL(request.url);
		if (!pathname.startsWith("/api/")) return env.ASSETS.fetch(request);

		const route = { "/api/chat": chat, "/api/chat/session": session }[pathname];
		if (!route) return fail(404, "not_found", "No such endpoint.");
		if (request.method !== "POST") return fail(405, "invalid", "Use POST.");
		if (!sameOrigin(request)) return fail(403, "invalid", "Wrong origin.");
		return route(request, env);
	},
} satisfies ExportedHandler<Env>;
