export const site = {
	name: "Benjamin Lucier",
	/** Meta/og description fallback for pages without one; 120–125 chars keeps
	 * it inside both the SERP (120–160) and social-preview (~125) windows. */
	seoDescription:
		"Benjamin Lucier, fullstack ML engineer: products, open source, resume and stack, in Rust, Python, TypeScript and Postgres.",
	url: "https://benjaminlucier.com",
	/** Substack publication; the signup card links to its subscribe page.
	 * Swap for a custom domain (e.g. a benjaminlucier.com subdomain) once it's set up. */
	newsletter: "https://benjaminlucier.substack.com",
	/** This site's source, linked from the footer. */
	source: "https://github.com/BenjaminLucier/benjaminlucier",
	/** Already public on the CV; the chatbot sends people here when it can't answer. */
	email: "benjaminlucier@gmail.com",
	/**
	 * Public Turnstile site key for the chat dialog: the benjaminlucier.com widget,
	 * whose secret is the Worker's TURNSTILE_SECRET. Dev builds use Cloudflare's
	 * test key instead (see src/components/chat/turnstile.ts).
	 */
	turnstileSiteKey: "0x4AAAAAAGYz-8GVaHXDKFzk",
};

export const social = [
	{
		href: "https://www.linkedin.com/in/benjaminlucier",
		label: "LinkedIn",
	},
	{
		href: "https://github.com/benjaminlucier",
		label: "GitHub",
	},
	{
		href: "https://www.youtube.com/@benjaminlucier",
		label: "YouTube",
	},
	{
		href: site.newsletter,
		label: "Substack",
	},
] as const;
