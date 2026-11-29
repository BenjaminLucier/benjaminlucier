/**
 * Cloudflare Turnstile, loaded only once someone opens the chat, so no page pays
 * for it up front. Each call to `getToken` renders a fresh widget in interaction-
 * only mode: most visitors never see it, and the few who must click see it in
 * the chat, above the input.
 */
import { site } from "~/lib/site";

type Turnstile = {
	render: (
		container: HTMLElement,
		options: {
			sitekey: string;
			appearance: "always" | "execute" | "interaction-only";
			action?: string;
			callback: (token: string) => void;
			"error-callback": (code: string) => void;
			"timeout-callback": () => void;
		},
	) => string;
	remove: (widgetId: string) => void;
};

declare global {
	interface Window {
		turnstile?: Turnstile;
	}
}

/**
 * The real widget only answers on its own hostnames, so dev builds use
 * Cloudflare's always-pass test key, which matches the test secret in .dev.vars.
 */
const SITE_KEY = import.meta.env.DEV
	? "1x00000000000000000000AA"
	: site.turnstileSiteKey;

const SCRIPT =
	"https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

let loading: Promise<Turnstile> | undefined;

/** Loads the Turnstile script once; a failed load can be retried. */
export function loadTurnstile(): Promise<Turnstile> {
	loading ??= new Promise<Turnstile>((resolve, reject) => {
		const script = document.createElement("script");
		script.src = SCRIPT;
		script.async = true;
		script.onload = () =>
			window.turnstile
				? resolve(window.turnstile)
				: reject(new Error("Turnstile didn't start."));
		script.onerror = () => {
			loading = undefined;
			script.remove();
			reject(new Error("Turnstile didn't load."));
		};
		document.head.append(script);
	});
	return loading;
}

/** Runs a challenge in `container` and resolves with its single-use token. */
export async function getToken(container: HTMLElement): Promise<string> {
	const turnstile = await loadTurnstile();
	return new Promise((resolve, reject) => {
		const id = turnstile.render(container, {
			sitekey: SITE_KEY,
			appearance: "interaction-only",
			action: "chat",
			callback: (token) => {
				turnstile.remove(id);
				resolve(token);
			},
			"error-callback": (code) => {
				turnstile.remove(id);
				reject(new Error(`Turnstile error ${code}`));
			},
			"timeout-callback": () => {
				turnstile.remove(id);
				reject(new Error("Turnstile timed out."));
			},
		});
	});
}
