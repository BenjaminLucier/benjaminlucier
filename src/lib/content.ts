import { siPostgresql, siPython, siRust, siTypescript } from "simple-icons";
import { site, social } from "./site.ts";

export const siteUrl = site.url;

/** Part of a paragraph or summary: plain text, or a link. */
export type Span = string | { text: string; href: string };

/** Plain text of spans, links included as their text. */
export const plain = (spans: Span[]) =>
	spans.map((span) => (typeof span === "string" ? span : span.text)).join("");

/** Markdown of spans, with links absolute so the GitHub README works anywhere. */
export const spansToMarkdown = (spans: Span[]) =>
	spans
		.map((span) =>
			typeof span === "string"
				? span
				: `[${span.text}](${new URL(span.href, site.url).toString()})`,
		)
		.join("");

/** The LinkedIn headline and chat prompt share this. */
export const headline = "Fullstack ML Engineer · Rust, Python, TypeScript";

/** The roles Ben is open to, shown in the site banner and known to the chatbot. */
export const openTo =
	"Staff / Senior Full-Stack SWE · Agentic / ML Applications · Full-time";

const aboutExperience: Span[] = [
	"I've spent 5 years building across frontend, backend, machine learning, infrastructure and DevOps. At ",
	{ text: "The Suite", href: "https://thesuite.com" },
	", I put ML recommendation systems into production with up to 36% engagement lift over baseline, owned API and billing infrastructure behind more than $10M ARR, and helped scale the engineering team 5x.",
];

const aboutToday: Span[] = [
	"These days I'm working on building the foundations of machine learning and agentic engineering in Rust: open-source primitives for traditional ML, agents and evaluation, and more. Lately I've been going deep on agentic engineering, building harnesses, tooling and validation pipelines that make agentic systems reliable. Those same harnesses and pipelines power the handful of products I solo build and ship.",
];

const aboutAdventure: Span[] = [
	"I love an adventure: I've travelled to ~30 countries, circumnavigated Vancouver Island on a sailboat, ridden my motorcycle from coast to coast, splitboarded up and down mountains in the Rockies, Alps and BC Coastal Ranges. When I am not writing code or planning my next adventure, I like to play chess and read.",
];

/** The website shows all three paragraphs; the GitHub README only the second. */
export const about: Span[][] = [aboutExperience, aboutToday, aboutAdventure];
export const githubIntro: Span[] = aboutToday;

export interface Badge {
	label: string;
	/** Brand colour behind the badge, as on the GitHub README shields. */
	color: string;
	/** simple-icons slug, for the shields.io badge logo. */
	slug: string;
	/** SVG path for the site's inline badge icon. */
	path: string;
}

export const badges: Badge[] = [
	{ label: "Rust", color: "#B7410E", slug: "rust", path: siRust.path },
	{ label: "Python", color: "#3776AB", slug: "python", path: siPython.path },
	{
		label: "TypeScript",
		color: "#3178C6",
		slug: "typescript",
		path: siTypescript.path,
	},
	{
		label: "PostgreSQL",
		color: "#4169E1",
		slug: "postgresql",
		path: siPostgresql.path,
	},
];

const socialHref = (label: string) => {
	const found = social.find((s) => s.label === label);
	if (!found) throw new Error(`Missing social link: ${label}`);
	return found.href;
};

interface LinkEntry {
	label: string;
	href: string;
	/** What this link becomes on GitHub; null omits it there. */
	github: { label: string; href: string } | null;
}

const links: LinkEntry[] = [
	{
		label: "GitHub",
		href: "https://github.com/BenjaminLucier",
		github: { label: "benjaminlucier.com", href: site.url },
	},
	{ label: "Resume", href: "/cv", github: null },
	{ label: "Tech Stack", href: "/stack", github: null },
	{
		label: "LinkedIn",
		href: socialHref("LinkedIn"),
		github: { label: "LinkedIn", href: socialHref("LinkedIn") },
	},
	{
		label: "Substack",
		href: site.newsletter,
		github: { label: "Substack", href: site.newsletter },
	},
	{
		label: "YouTube",
		href: socialHref("YouTube"),
		github: { label: "YouTube", href: socialHref("YouTube") },
	},
];

export const websiteLinks = links.map(({ label, href }) => ({ label, href }));
export const githubLinks = links.flatMap(({ github }) =>
	github ? [github] : [],
);

export interface ProjectLinks {
	site?: string;
	repo?: string;
	crate?: string;
	npm?: string;
}

export interface Project {
	slug: string;
	name: string;
	href: string;
	summary: Span[];
	/** Install command shown as a site chip and GitHub inline code. */
	command?: string;
	/** ISO date, YYYY-MM-DD, of the latest change; dates the sitemap. */
	date: string;
	links: ProjectLinks;
}

export interface Section {
	title: string;
	items: Project[];
}

const plainSummary = (text: string): Span[] => [text];

export const sections: Section[] = [
	{
		title: "Products",
		items: [
			{
				slug: "sophia-university",
				name: "sophia.university",
				href: "https://sophia.university",
				summary: [
					"STEM e-learning with interactive, Manim-style animations from my library ",
					{ text: "sophistry.dev", href: "https://sophistry.dev" },
					".",
				],
				date: "2026-12-10",
				links: { site: "https://sophia.university" },
			},
			{
				slug: "incredible",
				name: "incredible.tech",
				href: "https://incredible.tech",
				summary: plainSummary(
					"productivity primitives for you and your AI, over MCP: notes, goals, habits, workouts and more.",
				),
				date: "2026-10-13",
				links: { site: "https://incredible.tech" },
			},
			{
				slug: "practicechess",
				name: "practicechess.io",
				href: "https://practicechess.io",
				summary: plainSummary(
					"practise chess openings with spaced repetition on a Stockfish-powered board.",
				),
				date: "2026-12-10",
				links: { site: "https://practicechess.io" },
			},
			{
				slug: "travel-nexus",
				name: "travel.nexus",
				href: "https://travel.nexus",
				summary: plainSummary(
					"map-first trip planner with shareable trips and places from OpenStreetMap.",
				),
				date: "2026-10-01",
				links: { site: "https://travel.nexus" },
			},
			{
				slug: "pxstudio",
				name: "pxstud.io",
				href: "https://pxstud.io",
				summary: plainSummary(
					"pixel art and animation editor for the browser or desktop that works offline and is scriptable in Lua.",
				),
				date: "2026-10-19",
				links: { site: "https://pxstud.io" },
			},
			{
				slug: "truenorthexplained",
				name: "truenorthexplained.ca",
				href: "https://truenorthexplained.ca",
				summary: plainSummary(
					"plain-language guide to how Canada works, legally and politically, with a quiz.",
				),
				date: "2026-11-25",
				links: {
					site: "https://truenorthexplained.ca",
					repo: "https://github.com/BenjaminLucier/truenorthexplained",
				},
			},
		],
	},
	{
		title: "Rust ML & Agents",
		items: [
			{
				slug: "predict",
				name: "predict",
				href: "https://benjaminlucier.github.io/predict/",
				summary: plainSummary("supervised and unsupervised machine learning."),
				command: "cargo add predict",
				date: "2026-11-18",
				links: {
					site: "https://benjaminlucier.github.io/predict/",
					repo: "https://github.com/BenjaminLucier/predict",
					crate: "https://crates.io/crates/predict",
				},
			},
			{
				slug: "reinforcement",
				name: "reinforcement",
				href: "https://github.com/BenjaminLucier/reinforcement",
				summary: plainSummary("reinforcement learning."),
				command: "cargo add reinforcement",
				date: "2026-12-10",
				links: {
					repo: "https://github.com/BenjaminLucier/reinforcement",
					crate: "https://crates.io/crates/reinforcement",
				},
			},
			{
				slug: "recommend",
				name: "recommend",
				href: "https://github.com/BenjaminLucier/recommend",
				summary: plainSummary("recommender systems."),
				command: "cargo add recommend",
				date: "2026-12-10",
				links: {
					repo: "https://github.com/BenjaminLucier/recommend",
					crate: "https://crates.io/crates/recommend",
				},
			},
			{
				slug: "intellect",
				name: "intellect",
				href: "https://github.com/BenjaminLucier/intellect",
				summary: plainSummary("minimal agent framework."),
				command: "cargo add intellect",
				date: "2026-12-10",
				links: {
					repo: "https://github.com/BenjaminLucier/intellect",
					crate: "https://crates.io/crates/intellect",
				},
			},
			{
				slug: "evaluate",
				name: "evaluate",
				href: "https://github.com/BenjaminLucier/evaluate",
				summary: plainSummary("evals for LLM apps and agents."),
				command: "cargo add evaluate",
				date: "2026-12-10",
				links: {
					repo: "https://github.com/BenjaminLucier/evaluate",
					crate: "https://crates.io/crates/evaluate",
				},
			},
			{
				slug: "choreography",
				name: "choreography",
				href: "https://github.com/BenjaminLucier/choreography",
				summary: plainSummary("message board for agents, over MCP."),
				command: "cargo install choreography",
				date: "2026-12-10",
				links: {
					repo: "https://github.com/BenjaminLucier/choreography",
					crate: "https://crates.io/crates/choreography",
				},
			},
			{
				slug: "incognito",
				name: "incognito",
				href: "https://github.com/BenjaminLucier/incognito",
				summary: plainSummary(
					"detect and redact personal data in free text, library and CLI.",
				),
				command: "cargo add incognito",
				date: "2026-12-10",
				links: {
					repo: "https://github.com/BenjaminLucier/incognito",
					crate: "https://crates.io/crates/incognito",
				},
			},
			{
				slug: "tautology",
				name: "tautology",
				href: "https://tautology.dev",
				summary: plainSummary(
					"the CLI for tautology.dev, your harness's harness.",
				),
				command: "cargo install tautology",
				date: "2026-12-10",
				links: {
					site: "https://tautology.dev",
					repo: "https://github.com/BenjaminLucier/tautology",
					crate: "https://crates.io/crates/tautology",
				},
			},
			{
				slug: "vcs",
				name: "vcs",
				href: "https://github.com/BenjaminLucier/vcs",
				summary: plainSummary(
					"version control, reimagined for agentic engineering.",
				),
				command: "cargo install vcs",
				date: "2026-12-10",
				links: {
					repo: "https://github.com/BenjaminLucier/vcs",
					crate: "https://crates.io/crates/vcs",
				},
			},
		],
	},
	{
		title: "SDKs",
		items: [
			{
				slug: "cloudflare-rs",
				name: "cloudflare-rs",
				href: "https://github.com/BenjaminLucier/cloudflare-rs",
				summary: plainSummary(
					"async Rust clients for Cloudflare Images and Stream.",
				),
				command: "cargo add cf-images cf-stream",
				date: "2026-10-21",
				links: { repo: "https://github.com/BenjaminLucier/cloudflare-rs" },
			},
			{
				slug: "stadiamaps",
				name: "stadiamaps",
				href: "https://github.com/BenjaminLucier/stadiamaps",
				summary: plainSummary("async Rust client for the Stadia Maps API."),
				command: "cargo add stadiamaps",
				date: "2026-12-07",
				links: {
					repo: "https://github.com/BenjaminLucier/stadiamaps",
					crate: "https://crates.io/crates/stadiamaps",
				},
			},
			{
				slug: "maplibre-solidjs",
				name: "maplibre-solidjs",
				href: "https://benjaminlucier.github.io/maplibre-solidjs/",
				summary: plainSummary("SolidJS 2 components for MapLibre GL JS."),
				command: "pnpm add maplibre-solidjs",
				date: "2026-11-18",
				links: {
					site: "https://benjaminlucier.github.io/maplibre-solidjs/",
					repo: "https://github.com/BenjaminLucier/maplibre-solidjs",
					npm: "https://www.npmjs.com/package/maplibre-solidjs",
				},
			},
		],
	},
	{
		title: "Terminal",
		items: [
			{
				slug: "pizza",
				name: "pizza",
				href: "https://github.com/BenjaminLucier/pizza",
				summary: plainSummary("order pizza from your terminal."),
				command: "cargo install pizza",
				date: "2026-12-13",
				links: {
					repo: "https://github.com/BenjaminLucier/pizza",
					crate: "https://crates.io/crates/pizza",
				},
			},
			{
				slug: "pussy",
				name: "pussy",
				href: "https://github.com/BenjaminLucier/pussy",
				summary: plainSummary(
					"cautious cat: exact in pipes, safe on terminals.",
				),
				command: "cargo install pussy",
				date: "2026-12-10",
				links: {
					repo: "https://github.com/BenjaminLucier/pussy",
					crate: "https://crates.io/crates/pussy",
				},
			},
			{
				slug: "anzan",
				name: "anzan",
				href: "https://github.com/BenjaminLucier/anzan",
				summary: plainSummary("terminal trainer for mental math."),
				command: "cargo install anzan",
				date: "2026-11-13",
				links: {
					repo: "https://github.com/BenjaminLucier/anzan",
					crate: "https://crates.io/crates/anzan",
				},
			},
			{
				slug: "gauntlet",
				name: "gauntlet",
				href: "https://github.com/BenjaminLucier/gauntlet",
				summary: plainSummary("terminal trainer for Rust."),
				command: "cargo install gauntlet",
				date: "2026-11-16",
				links: {
					repo: "https://github.com/BenjaminLucier/gauntlet",
					crate: "https://crates.io/crates/gauntlet",
				},
			},
		],
	},
	{
		title: "Other",
		items: [
			{
				slug: "sophistry",
				name: "sophistry",
				href: "https://sophistry.dev",
				summary: plainSummary(
					"Manim-inspired live maths animations and charts for the web.",
				),
				date: "2026-10-31",
				links: {
					site: "https://sophistry.dev",
					repo: "https://github.com/BenjaminLucier/sophistry",
					npm: "https://www.npmjs.com/org/sophistry",
				},
			},
			{
				slug: "pathfinding",
				name: "pathfinding",
				href: "/pathfinding",
				summary: plainSummary(
					"visualizer that races A*, Dijkstra, BFS and DFS on one maze.",
				),
				date: "2026-11-13",
				links: { site: "/pathfinding" },
			},
		],
	},
];

/** Every project, flattened in section order. */
export const projects: Project[] = sections.flatMap((section) => section.items);

export const websiteFooterNote =
	"This site and its GitHub README share one source of truth, under the MIT licence. My photos and personal information are of course not MIT, but feel free to use this as a starting point for your own portfolio.";

export const githubFooterNote =
	"This repository is also the source of [benjaminlucier.com](https://benjaminlucier.com), under the [MIT](LICENSE) licence. My photos and personal information are of course not MIT, but feel free to use this as a starting point for your own portfolio.";
