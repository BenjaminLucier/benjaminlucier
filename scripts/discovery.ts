// Generates the discovery files in public/ from the site and project data
// in src/lib:
//   llms.txt    — llmstxt.org overview for AI agents
//   sitemap.xml — for search engines (referenced from robots.txt)
// Runs automatically before `pnpm build`.
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { plain, projects, sections } from "../src/lib/content.ts";
import { site, social } from "../src/lib/site.ts";

const root = resolve(import.meta.dirname, "..");
const url = (href: string) => new URL(href, site.url).toString();

const summary =
	`Personal site and README of ${site.name}, a fullstack ML engineer: ` +
	"products, open-source projects, resume, tech stack and links.";

const intro =
	`${site.name} builds applications end to end, from the database and ` +
	"backend to the frontend, cloud infrastructure and CI/CD, mostly in Rust, " +
	"Python, TypeScript and SQL. He has put ML recommendation systems into " +
	"production, owned infrastructure behind more than $10M ARR, helped scale " +
	"an engineering team 5x, and loves taking products from zero to one. Outside of " +
	"work: travel (~30 countries), sailing, motorcycling, splitboarding, " +
	"chess and reading.";

const socialNotes: Record<string, string> = {
	LinkedIn: "Professional profile and contact",
	GitHub: "Code and open-source work",
	YouTube: "Videos",
	Substack: "Newsletter: new work and writing by email",
};

const lines = [
	`# ${site.name}`,
	"",
	`> ${summary}`,
	"",
	intro,
	"",
	"## About",
	"",
	`- [Home](${url("/")}): About Benjamin, his products and his open source`,
	`- [Stack](${url("/stack")}): Technologies and tools he works with, grouped by area`,
	`- [Resume](${url("/cv")}): Resume page; a PDF version is at [cv.pdf](${url("/cv.pdf")})`,
	"",
	...sections.flatMap((section) => [
		`## ${section.title}`,
		"",
		...section.items.map(
			(item) => `- [${item.name}](${url(item.href)}): ${plain(item.summary)}`,
		),
		"",
	]),
	"## Elsewhere",
	"",
	...social.map(
		(s) =>
			`- [${s.label}](${s.href})${socialNotes[s.label] ? `: ${socialNotes[s.label]}` : ""}`,
	),
	"",
	"## Optional",
	"",
	`- [AI catalog](${url("/.well-known/ai-catalog.json")}): Machine-readable capability manifest (ARD spec)`,
	"",
];

writeFileSync(resolve(root, "public/llms.txt"), lines.join("\n"));
console.log(`Generated public/llms.txt (${projects.length} entries)`);

// --- sitemap.xml -----------------------------------------------------------

// Deterministic (newest content date) so regenerating never dirties the tree
const today = projects
	.map((p) => p.date)
	.sort()
	.at(-1);
const sitemapEntries = [
	{ path: "/", lastmod: today },
	...projects
		.filter((p) => p.href.startsWith("/"))
		.map((p) => ({ path: p.href, lastmod: p.date })),
	{ path: "/cv", lastmod: today },
	{ path: "/stack", lastmod: today },
];

const sitemap = [
	'<?xml version="1.0" encoding="UTF-8"?>',
	'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
	...sitemapEntries.map(
		({ path, lastmod }) =>
			`\t<url><loc>${url(path)}</loc><lastmod>${lastmod}</lastmod></url>`,
	),
	"</urlset>",
	"",
];

writeFileSync(resolve(root, "public/sitemap.xml"), sitemap.join("\n"));
console.log(`Generated public/sitemap.xml (${sitemapEntries.length} pages)`);
