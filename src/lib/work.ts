import type { Thumbnail } from "./thumbnails";

export interface WorkLinks {
	/** The live site or page. */
	site?: string;
	/** The source on GitHub, which also says it is open source. */
	repo?: string;
	/** The published crate on crates.io. */
	crate?: string;
	/** The published package (or scope) on npm. */
	npm?: string;
}

/**
 * Where an entry is listed. Products come first; the rest are the open-source groups, in the
 * order the portfolio, README and discovery files show them.
 */
export type WorkGroup = "products" | "ml" | "sdks" | "terminal" | "other";

export const workSections: {
	title: string;
	groups: { id: WorkGroup; title?: string }[];
}[] = [
	{ title: "Products", groups: [{ id: "products" }] },
	{
		title: "Open Source",
		groups: [
			{ id: "ml", title: "Rust Machine Learning" },
			{ id: "sdks", title: "SDKs" },
			{ id: "terminal", title: "Terminal" },
			{ id: "other", title: "Other" },
		],
	},
];

export interface Work {
	slug: string;
	title: string;
	summary: string;
	/** ISO date, YYYY-MM-DD, of the latest change; dates the sitemap. */
	date: string;
	group: WorkGroup;
	/** Where the work lives; the card links straight to it. A path (`/…`) stays on this site. */
	href: string;
	/** Shown as icon links in the card's corner, in this order; `href` stays the card's own link. */
	links: WorkLinks;
	/** Also shown in the Featured section on the home page, in this order. */
	featured?: boolean;
	/** Card image; see src/lib/thumbnails.ts. */
	thumbnail: Thumbnail;
}

const entries: Work[] = [
	{
		slug: "incredible",
		title: "incredible",
		group: "products",
		summary:
			"Productivity primitives for you and your AI, over MCP: notes, goals, habits, workouts, flashcards and more.",
		date: "2026-10-13",
		href: "https://incredible.tech",
		links: { site: "https://incredible.tech" },
		featured: true,
		thumbnail: { scene: "generative", options: { style: "flow" } },
	},
	{
		slug: "pxstudio",
		title: "pxstudio",
		group: "products",
		summary:
			"A pixel art and animation editor for the browser or desktop that works offline and is scriptable in Lua.",
		date: "2026-10-19",
		href: "https://pxstud.io",
		links: { site: "https://pxstud.io" },
		featured: true,
		thumbnail: { scene: "generative", options: { style: "dither" } },
	},
	{
		slug: "predict",
		title: "predict",
		group: "ml",
		summary:
			"A batteries-included machine learning framework for Rust, with a consistent, scikit-learn-style API.",
		date: "2026-11-18",
		href: "https://benjaminlucier.github.io/predict/",
		links: {
			site: "https://benjaminlucier.github.io/predict/",
			repo: "https://github.com/BenjaminLucier/predict",
			crate: "https://crates.io/crates/predict",
		},
		thumbnail: {
			scene: "glyph",
			// An italic maths serif, so the hat sits on the y (Mincho sets it beside it).
			options: {
				text: "ŷ",
				style: "italic 500",
				family: '"STIX Two Text", "Times New Roman", serif',
			},
		},
	},
	{
		slug: "recommend",
		title: "recommend",
		group: "ml",
		summary:
			"Recommender systems for Rust, from rows of users and items to recommendations: ItemKNN, EASE, ALS and more.",
		date: "2026-12-10",
		href: "https://github.com/BenjaminLucier/recommend",
		links: {
			repo: "https://github.com/BenjaminLucier/recommend",
			crate: "https://crates.io/crates/recommend",
		},
		// Truncated SVD, the matrix factorisation behind collaborative filtering.
		thumbnail: {
			scene: "formula",
			options: { tex: "R \\approx U \\Sigma V^{\\top}" },
		},
	},
	{
		slug: "reinforcement",
		title: "reinforcement",
		group: "ml",
		summary:
			"Traditional reinforcement learning for Rust, with no neural networks: SARSA, Q-learning, Monte Carlo and more.",
		date: "2026-12-10",
		href: "https://github.com/BenjaminLucier/reinforcement",
		links: {
			repo: "https://github.com/BenjaminLucier/reinforcement",
			crate: "https://crates.io/crates/reinforcement",
		},
		// The Bellman optimality equation, which Q-learning solves by sampling.
		thumbnail: {
			scene: "formula",
			options: {
				tex: "Q^*(s,a) = \\mathbb{E}\\big[\\, r + \\gamma \\max\\limits_{a'} Q^*(s',a') \\,\\big]",
			},
		},
	},
	{
		slug: "intellect",
		title: "intellect",
		group: "ml",
		summary:
			"A minimal, pluggable skeleton for agentic applications in Rust: models, tools run in parallel, hooks, stores and MCP.",
		date: "2026-12-10",
		href: "https://github.com/BenjaminLucier/intellect",
		links: {
			repo: "https://github.com/BenjaminLucier/intellect",
			crate: "https://crates.io/crates/intellect",
		},
		thumbnail: { scene: "agent" },
	},
	{
		slug: "evaluate",
		title: "evaluate",
		group: "ml",
		summary:
			"An evaluation harness for LLM applications and agents in Rust: your own types, any provider, and scores with confidence intervals.",
		date: "2026-12-10",
		href: "https://github.com/BenjaminLucier/evaluate",
		links: {
			repo: "https://github.com/BenjaminLucier/evaluate",
			crate: "https://crates.io/crates/evaluate",
		},
		thumbnail: { scene: "intervals" },
	},
	{
		slug: "sophistry",
		title: "sophistry",
		group: "other",
		summary:
			"Manim-inspired, live maths animations and charts for the web, in TypeScript with SolidJS and React bindings.",
		date: "2026-10-31",
		href: "https://sophistry.dev",
		links: {
			site: "https://sophistry.dev",
			repo: "https://github.com/BenjaminLucier/sophistry",
			npm: "https://www.npmjs.com/org/sophistry",
		},
		featured: true,
		thumbnail: { scene: "epicycle" },
	},
	{
		slug: "cf-images",
		title: "cf-images",
		group: "sdks",
		summary:
			"An async Rust client for Cloudflare Images, published on crates.io as part of cloudflare-rs.",
		date: "2026-10-21",
		href: "https://github.com/BenjaminLucier/cloudflare-rs/tree/main/crates/cf-images",
		links: {
			repo: "https://github.com/BenjaminLucier/cloudflare-rs/tree/main/crates/cf-images",
			crate: "https://crates.io/crates/cf-images",
		},
		thumbnail: { scene: "generative", options: { style: "voronoi" } },
	},
	{
		slug: "cf-stream",
		title: "cf-stream",
		group: "sdks",
		summary:
			"An async Rust client for Cloudflare Stream, published on crates.io as part of cloudflare-rs.",
		date: "2026-10-21",
		href: "https://github.com/BenjaminLucier/cloudflare-rs/tree/main/crates/cf-stream",
		links: {
			repo: "https://github.com/BenjaminLucier/cloudflare-rs/tree/main/crates/cf-stream",
			crate: "https://crates.io/crates/cf-stream",
		},
		thumbnail: { scene: "generative", options: { style: "ridgelines" } },
	},
	{
		slug: "stadiamaps",
		title: "stadiamaps",
		group: "sdks",
		summary:
			"An async Rust client for the Stadia Maps API, published on crates.io.",
		date: "2026-12-07",
		href: "https://github.com/BenjaminLucier/stadiamaps",
		links: {
			repo: "https://github.com/BenjaminLucier/stadiamaps",
			crate: "https://crates.io/crates/stadiamaps",
		},
		thumbnail: { scene: "generative", options: { style: "truchet" } },
	},
	{
		slug: "anzan",
		title: "anzan",
		group: "terminal",
		summary:
			"A terminal trainer for mental math in Rust: timed drills, a stats dashboard and modes that find your weak spots.",
		date: "2026-11-13",
		href: "https://github.com/BenjaminLucier/anzan",
		links: {
			repo: "https://github.com/BenjaminLucier/anzan",
			crate: "https://crates.io/crates/anzan",
		},
		thumbnail: { scene: "glyph", options: { text: "暗算" } },
	},
	{
		slug: "gauntlet",
		title: "gauntlet",
		group: "terminal",
		summary:
			"128 Rust practice problems in a terminal trainer that tests your code on save and times you against reference solutions.",
		date: "2026-11-16",
		href: "https://github.com/BenjaminLucier/gauntlet",
		links: {
			repo: "https://github.com/BenjaminLucier/gauntlet",
			crate: "https://crates.io/crates/gauntlet",
		},
		thumbnail: { scene: "glyph", options: { text: "128" } },
	},
	{
		slug: "pizza",
		title: "pizza",
		group: "terminal",
		summary:
			"Order pizza from your terminal: find a store, build and price an order in an interactive cart, pay and follow it to your door.",
		date: "2026-12-13",
		href: "https://github.com/BenjaminLucier/pizza",
		links: {
			repo: "https://github.com/BenjaminLucier/pizza",
			crate: "https://crates.io/crates/pizza",
		},
		thumbnail: { scene: "glyph", options: { text: "🍕" } },
	},
	{
		slug: "maplibre-solidjs",
		title: "maplibre-solidjs",
		group: "sdks",
		summary:
			"SolidJS 2 components for MapLibre GL JS, typed and faithful to its API: every option, event, source, layer and control.",
		date: "2026-11-18",
		href: "https://benjaminlucier.github.io/maplibre-solidjs/",
		links: {
			site: "https://benjaminlucier.github.io/maplibre-solidjs/",
			repo: "https://github.com/BenjaminLucier/maplibre-solidjs",
			npm: "https://www.npmjs.com/package/maplibre-solidjs",
		},
		thumbnail: { scene: "compass" },
	},
	{
		slug: "truenorthexplained",
		title: "true north explained",
		group: "other",
		summary:
			"A plain-language guide to how Canada works, legally and politically, with a short quiz at the end of every page.",
		date: "2026-11-25",
		href: "https://truenorthexplained.ca",
		links: {
			site: "https://truenorthexplained.ca",
			repo: "https://github.com/BenjaminLucier/truenorthexplained",
		},
		thumbnail: { scene: "mapleLeaf" },
	},
	{
		slug: "travel-nexus",
		title: "travel nexus",
		group: "products",
		summary:
			"A map-first trip planner with shareable trips and places curated from the whole OpenStreetMap planet.",
		date: "2026-10-01",
		href: "https://travel.nexus",
		links: { site: "https://travel.nexus" },
		thumbnail: { scene: "map" },
	},
	{
		slug: "pathfinding",
		title: "pathfinding",
		group: "other",
		summary:
			"A visualizer that races A*, Dijkstra, BFS and DFS on the same maze, drawn both as a grid and as a graph.",
		date: "2026-11-13",
		href: "/pathfinding",
		links: { site: "/pathfinding" },
		thumbnail: {
			scene: "pathfinding",
			options: {
				seed: 5,
				algorithm: "bfs",
				cell: 20,
				progress: 0.85,
				pathShown: 0.75,
			},
		},
	},
	{
		slug: "benjaminlucier",
		title: "portfolio",
		group: "other",
		summary:
			"This site: my portfolio, CV and stack, rendered at build time to static HTML.",
		date: "2026-10-08",
		href: "https://benjaminlucier.com",
		links: {
			site: "https://benjaminlucier.com",
			repo: "https://github.com/BenjaminLucier/benjaminlucier",
		},
		thumbnail: { scene: "circumpunct" },
	},
];

const groupOrder = workSections.flatMap((s) => s.groups.map((g) => g.id));

/** Every entry, by section and group; within a group, in the order written above. */
export const work: Work[] = entries.toSorted(
	(a, b) => groupOrder.indexOf(a.group) - groupOrder.indexOf(b.group),
);

export const getWork = (slug: string) => work.find((w) => w.slug === slug);
