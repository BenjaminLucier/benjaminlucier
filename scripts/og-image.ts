// Renders public/og.png (the 1200x630 social preview card) from the shared
// content in src/lib/content.ts. Run by `pnpm build` and `pnpm og`.
// Usage: node scripts/og-image.ts

import { resolve } from "node:path";
import { chromium } from "playwright";
import { headline, siteUrl } from "../src/lib/content.ts";
import { site } from "../src/lib/site.ts";

const root = resolve(import.meta.dirname, "..");
const host = new URL(siteUrl).host;
const esc = (text: string) =>
	text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

const html = `<!doctype html>
<style>
	* { box-sizing: border-box; margin: 0; padding: 0; }
	body {
		width: 1200px; height: 630px; background: #121212; color: #f2f2f2;
		font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif;
		display: flex; flex-direction: column; justify-content: space-between; padding: 72px;
	}
	.top { display: flex; align-items: center; gap: 20px; font-size: 26px; color: #a0a0a0; }
	.mark {
		width: 64px; height: 64px; border-radius: 14px; background: #1b1b1b;
		border: 1px solid #2d2d2d; display: flex; align-items: center;
		justify-content: center; font-size: 34px; font-weight: 700;
		letter-spacing: -0.5px; color: #f2f2f2;
	}
	.hash { color: #7c7c7c; }
	h1 { font-size: 108px; font-weight: 700; letter-spacing: -4px; line-height: 1; }
	.sub { margin-top: 22px; font-size: 34px; color: #a0a0a0; }
	.bottom {
		display: flex; align-items: center; justify-content: space-between;
		border-top: 1px solid #2d2d2d; padding-top: 28px; font-size: 26px; color: #a0a0a0;
	}
	.url { color: #7ab0ff; text-decoration: underline; text-underline-offset: 6px; }
</style>
<div class="top">
	<div class="mark">BL</div>
	<div>benjaminlucier <span class="hash">/</span> README.md</div>
</div>
<div>
	<h1>${esc(site.name)}</h1>
	<div class="sub">${esc(headline)}</div>
</div>
<div class="bottom">
	<span class="url">${esc(host)}</span>
	<span>Products · Open source · Resume · Tech Stack</span>
</div>`;

const browser = await chromium.launch();
try {
	const page = await browser.newPage({
		viewport: { width: 1200, height: 630 },
		deviceScaleFactor: 1,
	});
	await page.setContent(html);
	await page.screenshot({ path: resolve(root, "public/og.png") });
} finally {
	await browser.close();
}
console.log("Generated public/og.png");
