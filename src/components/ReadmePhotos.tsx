import { createSignal, For, onSettled } from "solid-js";

/** Shown in order, cropped to the same frame so the box never jumps. */
const photos = [
	{
		src: "/FeaturedImage2.webp",
		alt: "Benjamin Lucier smiling, carrying a boy in an orange shirt on his shoulders",
		width: 512,
		height: 683,
		position: "50% 62%",
	},
	{
		src: "/FeaturedImage3.webp",
		alt: "Benjamin Lucier crouched beside his loaded touring motorcycle on a gravel roadside, mountains behind",
		width: 512,
		height: 909,
		position: "50% 70%",
	},
	{
		src: "/FeaturedImage1.webp",
		alt: "Benjamin Lucier dancing at a wedding, tie around his neck",
		width: 512,
		height: 384,
		position: "52% 50%",
	},
	{
		src: "/FeaturedImage4.webp",
		alt: "Benjamin Lucier taking a selfie on a snowy mountain ridge, a friend in ski goggles behind him",
		width: 512,
		height: 683,
		position: "50% 90%",
	},
] as const;

/** How long each photo shows before the next fades in. */
const SHOW_MS = 3000;
/** Length of the crossfade. */
const FADE_MS = 900;

/** One frame cycling through the photos, floated left in the README intro. */
export default function ReadmePhotos() {
	const [current, setCurrent] = createSignal(0);
	let timer: number | undefined;
	let auto = false;

	const next = () => setCurrent((i) => (i + 1) % photos.length);

	function schedule() {
		window.clearTimeout(timer);
		if (!auto) return;
		timer = window.setTimeout(() => {
			if (!document.hidden) next();
			schedule();
		}, SHOW_MS);
	}

	onSettled(() => {
		auto = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
		schedule();
		return () => {
			auto = false;
			window.clearTimeout(timer);
		};
	});

	return (
		<button
			type="button"
			onClick={() => {
				next();
				schedule();
			}}
			aria-label="Show the next photo"
			class="relative float-left mt-1 mr-5 mb-2 aspect-[4/5] w-28 cursor-pointer overflow-hidden rounded-md border border-rule sm:w-40"
		>
			<For each={photos}>
				{(photo, i) => {
					const showing = () => current() === i();
					return (
						<img
							src={photo.src}
							alt={showing() ? photo.alt : ""}
							width={photo.width}
							height={photo.height}
							loading="lazy"
							class="absolute inset-0 size-full object-cover"
							style={{
								"object-position": photo.position,
								opacity: showing() ? 1 : 0,
								transition: `opacity ${FADE_MS}ms ease`,
							}}
						/>
					);
				}}
			</For>
		</button>
	);
}
