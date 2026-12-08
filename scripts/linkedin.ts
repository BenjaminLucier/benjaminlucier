// Writes cv/linkedin.md: the CV's work experience, laid out as LinkedIn's
// profile form fields for copy-pasting by hand, plus the two Featured links.
// Reads the `metadata(...) <cv>` tags in cv/cv.typ through `typst eval`, and
// the About text from src/lib/about.ts, which the home page also renders.
// Usage: node scripts/linkedin.ts

import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { about, headline, plain } from "../src/lib/about.ts";

const SOURCE = "cv/cv.typ";
const OUT = "cv/linkedin.md";
/** LinkedIn's limit on Experience and Project descriptions. */
const DESCRIPTION_LIMIT = 2000;
/** LinkedIn's limit on the headline. */
const HEADLINE_LIMIT = 220;
/** LinkedIn's limit on the About section. */
const ABOUT_LIMIT = 2600;

/** Typst content as `typst eval` serializes it. */
type Content =
	| string
	| {
			func: string;
			text?: string;
			body?: Content;
			dest?: string;
			children?: Content[];
			double?: boolean;
	  };

type Tag =
	| { kind: "section"; title: string }
	| {
			kind: "entry";
			title: Content;
			aside: Content;
			sub: Content;
			aside2: Content;
			bullets: Content[];
			/** False leaves the entry out. */
			linkedin: boolean;
	  }
	| {
			kind: "career-break";
			type: string;
			start: string;
			end: string;
			highlights: Content[];
	  };

type Entry = Extract<Tag, { kind: "entry" }>;

/** The fields of a LinkedIn position. */
interface Position {
	title: string;
	company: string;
	location: string;
	start: string;
	end: string;
	bullets: string[];
}

/** Flattens content to plain text, since LinkedIn fields take no formatting. */
function text(c: Content): string {
	if (typeof c === "string") return c;
	switch (c.func) {
		case "text":
		case "raw":
		case "symbol":
			return c.text ?? "";
		case "space":
			return " ";
		case "linebreak":
			return "\n";
		case "smartquote":
			return c.double === false ? "'" : '"';
		case "sequence":
			return (c.children ?? []).map(text).join("");
		default:
			// link, strong, emph and similar wrap a body.
			return c.body ? text(c.body) : "";
	}
}

function description(lines: string[]): string {
	return lines.map((l) => `• ${l}`).join("\n");
}

/** A plain-text field, fenced so it copies cleanly. */
function field(name: string, value: string): string {
	return `${name}:\n\n\`\`\`text\n${value}\n\`\`\`\n`;
}

function describe(lines: string[]): string {
	const body = description(lines);
	const note =
		body.length > DESCRIPTION_LIMIT
			? ` (${body.length}/${DESCRIPTION_LIMIT}, over the limit)`
			: ` (${body.length}/${DESCRIPTION_LIMIT})`;
	return field(`Description${note}`, body);
}

function position(p: Position): string {
	const out = [
		`### ${p.title} — ${p.company}\n`,
		`- **Title:** ${p.title}`,
		`- **Company:** ${p.company}`,
	];
	if (p.location === "Remote") out.push("- **Location type:** Remote");
	else if (p.location) out.push(`- **Location:** ${p.location}`);
	out.push(
		`- **Start date:** ${p.start}`,
		`- **End date:** ${p.end !== "Present" ? p.end : "(currently working here)"}`,
	);
	out.push("", describe(p.bullets));
	return out.join("\n");
}

function experience(e: Entry): string {
	const [start = "", end = "Present"] = text(e.aside)
		.split(/\s*[—–-]\s*/)
		.map((s) => s.trim());
	return position({
		title: text(e.title),
		company: text(e.sub),
		location: text(e.aside2),
		start,
		end,
		bullets: e.bullets.map(text),
	});
}

/** The Featured cards are links only, with no descriptions. */
function featuredSection(): string {
	return [
		"## Featured\n",
		"_Profile → Featured → + → Add a link, and leave the description empty._\n",
		"- **Portfolio:** https://benjaminlucier.com/portfolio",
		"- **GitHub:** https://github.com/BenjaminLucier\n",
	].join("\n");
}

function headlineSection(): string {
	const note =
		headline.length > HEADLINE_LIMIT
			? `${headline.length}/${HEADLINE_LIMIT}, over the limit`
			: `${headline.length}/${HEADLINE_LIMIT}`;
	return [
		"## Headline\n",
		"_Profile → edit intro (pencil by your name)._\n",
		field(`Headline (${note})`, headline),
	].join("\n");
}

function aboutSection(): string {
	const body = about.map(plain).join("\n\n");
	const note =
		body.length > ABOUT_LIMIT
			? `${body.length}/${ABOUT_LIMIT}, over the limit`
			: `${body.length}/${ABOUT_LIMIT}`;
	return [
		"## About\n",
		"_Profile → About → edit (pencil)._\n",
		field(`About (${note})`, body),
	].join("\n");
}

function careerBreak(b: Extract<Tag, { kind: "career-break" }>): string {
	const body = description(b.highlights.map(text));
	const out = [
		"### Career break\n",
		"_Profile → Add profile section → Add career break._\n",
		`- **Type:** ${b.type}`,
		`- **Start date:** ${b.start}`,
		`- **End date:** ${b.end !== "Present" ? b.end : "(currently on this career break)"}`,
		"",
		field(`Description (${body.length} characters)`, body),
	];
	return out.join("\n");
}

const SECTIONS: Record<
	string,
	{ heading: string; note: string; render: typeof experience }
> = {
	"Work Experience": {
		heading: "Experience",
		note: "Profile → Add profile section → Add position.",
		render: experience,
	},
};

export function linkedin(root = process.cwd()): string {
	const json = execFileSync(
		"typst",
		["eval", "--root", root, "--in", SOURCE, "query(<cv>).map(it => it.value)"],
		{ cwd: root, encoding: "utf8" },
	);
	const tags = JSON.parse(json) as Tag[];

	// Rendered entries per LinkedIn heading, in CV order.
	const sections = new Map<string, { note: string; items: string[] }>();
	let section: (typeof SECTIONS)[string] | undefined;
	for (const tag of tags) {
		if (tag.kind === "section") {
			section = SECTIONS[tag.title];
			if (section && !sections.has(section.heading))
				sections.set(section.heading, { note: section.note, items: [] });
		} else if (tag.kind === "career-break") {
			sections.get(section?.heading ?? "")?.items.push(careerBreak(tag));
		} else if (section && tag.linkedin) {
			sections.get(section.heading)?.items.push(section.render(tag));
		}
	}

	const parts = [
		"# LinkedIn copy\n",
		`<!-- Generated from ${SOURCE} by scripts/linkedin.ts; don't edit by hand. -->\n`,
		"Fields for the LinkedIn profile forms, newest first, in the same order as the CV.\n",
	];
	parts.push(headlineSection(), aboutSection());
	parts.push(featuredSection());
	for (const [heading, { note, items }] of sections) {
		if (items.length > 0)
			parts.push(`## ${heading}\n`, `_${note}_\n`, ...items);
	}
	const md = `${parts.join("\n").trimEnd()}\n`;
	writeFileSync(`${root}/${OUT}`, md);
	return OUT;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	console.log(`wrote ${linkedin()}`);
}
