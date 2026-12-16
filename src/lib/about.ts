/** The LinkedIn headline, shown under your name; scripts/linkedin.ts copies it into cv/linkedin.md. */
export const headline = "Fullstack ML Engineer · Rust, Python, TypeScript";

/** The roles Ben is open to, beside "Open to work" on the home page; the chatbot knows it too. */
export const openTo =
	"Staff / Senior Fullstack SWE · Agentic / ML Applications · Fulltime, Remote, Americas";

/**
 * Part of a paragraph: plain text, or text that the home page links.
 * `linkedin` replaces that text in the LinkedIn copy.
 */
export type Span = string | { text: string; href: string; linkedin?: string };

/** Plain text of a paragraph, without its links (for LinkedIn). */
export const plain = (paragraph: Span[]) =>
	paragraph
		.map((s) => (typeof s === "string" ? s : (s.linkedin ?? s.text)))
		.join("");

/**
 * The About text, one array per paragraph. The home page renders it with its
 * links, and scripts/linkedin.ts copies it into cv/linkedin.md as plain text.
 */
export const about: Span[][] = [
	[
		"I'm a founder and ML engineer building the foundations of machine learning and agentic engineering in Rust: open-source primitives for models, tools, evaluation and orchestration that I think the future of software runs on. ",
		{
			text: "Check them out in my portfolio section",
			href: "/portfolio",
			linkedin: "You can see what they are at benjaminlucier.com",
		},
		".",
	],
	[
		"I also build products end to end, from database and backend to frontend and infrastructure. At ",
		{ text: "The Suite", href: "https://thesuite.com" },
		" I put ML recommendation systems into production with up to 36% engagement lift over baseline, owned API and billing infrastructure behind more than $10M ARR, and helped scale the engineering team 5x.",
	],
	[
		"I love an adventure: I've travelled to ~30 countries, circumnavigated Vancouver Island on a sailboat, ridden my motorcycle from coast to coast, splitboarded up and down mountains in the Rockies, Alps and BC Coastal Ranges. When I am not writing code or planning my next adventure, I like to play chess and read.",
	],
];
