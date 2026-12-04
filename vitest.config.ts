import { defineConfig } from "vitest/config";

/**
 * Unit tests for pure logic (`*.test.ts`, `pnpm test`), in node. Component tests run in real
 * browsers instead: `vitest.browser.config.ts`, `pnpm test:browser`. Its own file, so Vitest
 * doesn't load vite.config.ts and its prerender plugins.
 */
export default defineConfig({
	resolve: { alias: { "~": new URL("./src", import.meta.url).pathname } },
	test: {
		environment: "node",
		include: ["src/**/*.test.{ts,tsx}"],
		exclude: ["src/**/*.browser.test.{ts,tsx}"],
	},
});
