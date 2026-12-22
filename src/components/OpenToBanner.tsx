import { openTo } from "~/lib/content";

/** Site-wide status banner above the document box on every page. */
export default function OpenToBanner() {
	return (
		<p class="px-1 pt-3 pb-1.5 text-center font-sans text-xs leading-snug text-muted text-balance sm:px-2 sm:pt-4 sm:pb-2 sm:text-sm">
			<span
				class="relative mr-1.5 inline-flex size-2 align-middle"
				aria-hidden="true"
			>
				<span class="absolute inline-flex size-full rounded-full bg-ctp-green opacity-75 motion-safe:animate-ping" />
				<span class="relative inline-flex size-2 rounded-full bg-ctp-green" />
			</span>
			<span class="font-semibold text-ink">Open to Work</span>
			{` · ${openTo}`}
		</p>
	);
}
