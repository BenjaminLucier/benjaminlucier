/**
 * The chat session pass: proof that this visitor passed Turnstile recently.
 * Turnstile tokens are single-use, and a challenge per message would add a
 * second or so to every reply, so the Worker checks Turnstile once and hands
 * back this pass instead. It's stateless: an expiry and a hash of the visitor's
 * IP, signed with HMAC-SHA256. Binding it to the IP stops one solved challenge
 * from being shared across many machines; a visitor whose IP changes just
 * gets challenged again.
 */

/** How long a pass lasts. The rate limiter caps how much one pass can send. */
export const PASS_TTL_MS = 30 * 60 * 1000;

type Payload = { exp: number; ip: string };

const encoder = new TextEncoder();

const base64url = (bytes: Uint8Array) =>
	btoa(String.fromCharCode(...bytes))
		.replace(/\+/g, "-")
		.replace(/\//g, "_")
		.replace(/=+$/, "");

const fromBase64url = (text: string) =>
	Uint8Array.from(atob(text.replace(/-/g, "+").replace(/_/g, "/")), (c) =>
		c.charCodeAt(0),
	);

const hmacKey = (secret: string) =>
	crypto.subtle.importKey(
		"raw",
		encoder.encode(secret),
		{ name: "HMAC", hash: "SHA-256" },
		false,
		["sign", "verify"],
	);

/** A short, keyed hash of the IP, so the pass doesn't carry the address itself. */
async function ipTag(secret: string, ip: string) {
	const key = await hmacKey(secret);
	const mac = await crypto.subtle.sign("HMAC", key, encoder.encode(`ip:${ip}`));
	return base64url(new Uint8Array(mac).slice(0, 12));
}

export async function issuePass(secret: string, ip: string) {
	const payload: Payload = {
		exp: Date.now() + PASS_TTL_MS,
		ip: await ipTag(secret, ip),
	};
	const body = base64url(encoder.encode(JSON.stringify(payload)));
	const key = await hmacKey(secret);
	const mac = await crypto.subtle.sign(
		"HMAC",
		key,
		encoder.encode(`pass:${body}`),
	);
	return {
		pass: `${body}.${base64url(new Uint8Array(mac))}`,
		expires: payload.exp,
	};
}

/** Whether the pass is genuine, unexpired and was issued to this IP. */
export async function checkPass(
	secret: string,
	ip: string,
	pass: string | null,
): Promise<boolean> {
	const [body, mac] = pass?.split(".") ?? [];
	if (!body || !mac) return false;
	try {
		const key = await hmacKey(secret);
		// verify() compares in constant time.
		const genuine = await crypto.subtle.verify(
			"HMAC",
			key,
			fromBase64url(mac),
			encoder.encode(`pass:${body}`),
		);
		if (!genuine) return false;
		const payload = JSON.parse(
			new TextDecoder().decode(fromBase64url(body)),
		) as Payload;
		return payload.exp > Date.now() && payload.ip === (await ipTag(secret, ip));
	} catch {
		return false;
	}
}
