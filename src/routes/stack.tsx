import { For, Show } from "solid-js";
import DocPage from "~/components/DocPage";
import PageTitle from "~/components/PageTitle";
import { categories } from "~/lib/stack";

export default function Stack() {
	return (
		<DocPage file="stack.md">
			<PageTitle
				seoTitle="Tech Stack: Languages, Frameworks & Tools — Benjamin Lucier"
				description="The technologies Benjamin Lucier reaches for: TypeScript, SolidJS, Rust, Python, Cloudflare Workers, Postgres, annotated."
			/>
			<h1>Tech Stack</h1>
			<div class="grid gap-x-10 gap-y-8 sm:grid-cols-2 sm:gap-y-10">
				<For each={categories}>
					{(category) => (
						<section>
							<h2 class="mt-0! text-lg! sm:text-xl!">{category.title}</h2>
							<For each={category.groups}>
								{(group) => (
									<div class="mt-4">
										<Show when={group.label}>
											<h3 class="meta mb-2 font-semibold uppercase tracking-widest">
												{group.label}
											</h3>
										</Show>
										<ul class="list-disc space-y-1.5 pl-5 text-base marker:text-faint">
											<For each={group.items}>
												{(item) =>
													typeof item === "string" ? (
														<li>{item}</li>
													) : (
														<li>
															{item.name}
															<ul class="mt-1.5 list-[circle] space-y-1.5 pl-5 marker:text-faint">
																<For each={item.children}>
																	{(child) => <li>{child}</li>}
																</For>
															</ul>
														</li>
													)
												}
											</For>
										</ul>
									</div>
								)}
							</For>
						</section>
					)}
				</For>
			</div>
		</DocPage>
	);
}
