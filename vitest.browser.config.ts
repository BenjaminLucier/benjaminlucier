import solid from "@solidjs/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";

/**
 * Component tests in real browsers (`*.browser.test.{ts,tsx}`, `pnpm test:browser`): the UI kit's
 * layers (the select's list, the chat dialog, the phone menu) lean on the top layer, focus and
 * pointer events, which differ between engines, so every test runs in Chromium, WebKit and
 * Firefox. The site's stylesheet is loaded (`lib/test-support/browser-setup.ts`), so layers are
 * laid out and animated as on the site, and presence waits on the real exit animations.
 */
export default defineConfig({
	plugins: [solid({ extensions: [".tsx"] }), tailwindcss()],
	resolve: {
		alias: { "~": new URL("./src", import.meta.url).pathname },
		conditions: ["browser"],
	},
	// found late by Vite's scan, it would reload a test run mid-way
	optimizeDeps: { include: ["axe-core"] },
	test: {
		include: ["src/**/*.browser.test.{ts,tsx}"],
		setupFiles: ["./src/lib/test-support/browser-setup.ts"],
		// One file at a time per browser: side by side, a cold run failed a key press in Chromium
		// with "Frame was detached" whenever the Header tests ran beside the others.
		fileParallelism: false,
		browser: {
			enabled: true,
			headless: true,
			provider: playwright(),
			screenshotFailures: false,
			instances: [
				{ browser: "chromium" },
				{ browser: "webkit" },
				{ browser: "firefox" },
			],
		},
	},
});
