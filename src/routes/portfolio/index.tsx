import { For, Show } from "solid-js";
import PageTitle from "~/components/PageTitle";
import WorkCard from "~/components/WorkCard";
import { work, workSections } from "~/lib/work";

const slugify = (title: string) => title.toLowerCase().replaceAll(" ", "-");

export default function Portfolio() {
	return (
		<>
			<PageTitle
				seoTitle="Portfolio — Benjamin Lucier: Incredible, Travel Nexus & More"
				description="Benjamin Lucier's products, such as Incredible and Travel Nexus, and his open source, from machine learning in Rust to SDKs."
			/>
			<h1 class="mb-8 font-sans text-4xl font-bold tracking-tight text-ink">
				Portfolio
			</h1>
			<div class="flex flex-col gap-16">
				<For each={workSections}>
					{(section) => (
						<section aria-labelledby={slugify(section.title)}>
							<h2
								id={slugify(section.title)}
								class="mb-6 font-sans text-2xl font-bold tracking-tight text-ink"
							>
								{section.title}
							</h2>
							<div class="flex flex-col gap-12">
								<For each={section.groups}>
									{(group) => (
										<div>
											<Show when={group.title}>
												{(title) => (
													<h3 class="mb-5 font-sans text-sm font-semibold tracking-wide text-muted uppercase">
														{title()}
													</h3>
												)}
											</Show>
											<div class="grid gap-x-10 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
												<For each={work.filter((w) => w.group === group.id)}>
													{(w) => (
														<WorkCard work={w} level={group.title ? 4 : 3} />
													)}
												</For>
											</div>
										</div>
									)}
								</For>
							</div>
						</section>
					)}
				</For>
			</div>
		</>
	);
}
