import { For } from "solid-js";
import CopyCommand from "~/components/CopyCommand";
import DocPage from "~/components/DocPage";
import PageTitle from "~/components/PageTitle";
import ReadmePhotos from "~/components/ReadmePhotos";
import {
	about,
	badges,
	sections,
	websiteFooterNote,
	websiteLinks,
} from "~/lib/content";
import { site } from "~/lib/site";

export default function Home() {
	const year = new Date().getFullYear();
	return (
		<DocPage file="README.md" name>
			<PageTitle
				seoTitle="Benjamin Lucier — Fullstack ML Engineer"
				description="Benjamin Lucier, fullstack ML engineer: products, open source, resume and stack, in Rust, Python, TypeScript and Postgres."
			/>
			<ul class="mb-6 flex flex-wrap gap-2" aria-label="Languages">
				<For each={badges}>
					{(badge) => (
						<li
							class="inline-flex h-5 items-center gap-1.5 overflow-hidden font-sans text-[11px] leading-none font-semibold text-white"
							style={{ "background-color": badge.color }}
						>
							<span class="inline-flex h-full items-center bg-black/15 px-1.5">
								<svg
									xmlns="http://www.w3.org/2000/svg"
									viewBox="0 0 24 24"
									width="12"
									height="12"
									fill="currentColor"
									aria-hidden="true"
								>
									<path d={badge.path} />
								</svg>
							</span>
							<span class="pr-2">{badge.label}</span>
						</li>
					)}
				</For>
			</ul>

			<ul
				class="mb-7 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 font-sans"
				aria-label="Links"
			>
				<For each={websiteLinks}>
					{(link, index) => (
						<li class="inline-flex items-center gap-1.5">
							<a
								href={link.href}
								class="inline-block py-0.5 underline decoration-1 underline-offset-2 hover:decoration-2"
								{...(link.href.startsWith("http")
									? { target: "_blank", rel: "noopener noreferrer" }
									: {})}
							>
								{link.label}
							</a>
							{index() < websiteLinks.length - 1 && (
								<span class="text-muted" aria-hidden="true">
									·
								</span>
							)}
						</li>
					)}
				</For>
			</ul>

			<div class="flow-root">
				<ReadmePhotos />
				<For each={about}>
					{(paragraph) => (
						<p>
							<For each={paragraph}>
								{(span) =>
									typeof span === "string" ? (
										span
									) : (
										<a
											href={span.href}
											target="_blank"
											rel="noopener noreferrer"
											class="underline decoration-1 underline-offset-2 hover:decoration-2"
										>
											{span.text}
										</a>
									)
								}
							</For>
						</p>
					)}
				</For>
			</div>

			<For each={sections}>
				{(section) => {
					const maxChars = Math.max(
						0,
						...section.items.map((item) => item.command?.length ?? 0),
					);
					return (
						<section
							style={maxChars > 0 ? `--chip-chars: ${maxChars}` : undefined}
						>
							<h2>{section.title}</h2>
							<ul class="readme-list">
								<For each={section.items}>
									{(item) => (
										<li>
											<span class="readme-item-text">
												<span class="bullet" aria-hidden="true">
													•
												</span>
												<span>
													<a
														href={item.href}
														class="font-semibold underline decoration-1 underline-offset-2 hover:decoration-2"
														{...(item.href.startsWith("http")
															? {
																	target: "_blank",
																	rel: "noopener noreferrer",
																}
															: {})}
													>
														{item.name}
													</a>
													{": "}
													<For each={item.summary}>
														{(span) =>
															typeof span === "string" ? (
																span
															) : (
																<a
																	href={span.href}
																	target="_blank"
																	rel="noopener noreferrer"
																	class="underline decoration-1 underline-offset-2 hover:decoration-2"
																>
																	{span.text}
																</a>
															)
														}
													</For>
												</span>
											</span>
											{item.command && <CopyCommand command={item.command} />}
										</li>
									)}
								</For>
							</ul>
						</section>
					);
				}}
			</For>

			<hr class="my-8 border-rule" />
			<p class="text-sm">{websiteFooterNote}</p>
			<p class="mt-3 text-sm text-muted">
				{"Made with "}
				<a
					href="https://www.solidjs.com"
					target="_blank"
					rel="noopener noreferrer"
				>
					SolidJS
				</a>
				{", "}
				<a
					href="https://tailwindcss.com"
					target="_blank"
					rel="noopener noreferrer"
				>
					TailwindCSS
				</a>
				{" & Vibes · Hosted on "}
				<a
					href="https://www.cloudflare.com"
					target="_blank"
					rel="noopener noreferrer"
				>
					Cloudflare
				</a>
				{" · "}
				<a href={site.source} target="_blank" rel="noopener noreferrer">
					View Source
				</a>
				{` · © ${site.name} ${year}`}
			</p>
		</DocPage>
	);
}
