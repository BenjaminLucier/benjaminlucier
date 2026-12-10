import { onSettled } from "solid-js";
import { glyphColours } from "~/lib/generative-art";
import type { SceneSize } from "~/lib/thumbnail-scene";

export type FormulaSceneOptions = {
	/** The formula, in TeX, as KaTeX reads it. */
	tex: string;
};

/**
 * A formula typeset by KaTeX, as large as fits and shaded from the palette's blue to its
 * mauve like the glyph scenes. KaTeX is loaded here only, so no other page carries it.
 */
export default function Formula(
	props: SceneSize & FormulaSceneOptions & { onReady: () => void },
) {
	let boxRef: HTMLDivElement | undefined;
	const colours = glyphColours();

	onSettled(() => {
		const box = boxRef;
		if (!box) return;
		Promise.all([import("katex"), import("katex/dist/katex.min.css")])
			.then(async ([{ default: katex }]) => {
				katex.render(props.tex, box, { displayMode: false, output: "html" });
				// Layout asks for the KaTeX fonts; wait for them before measuring.
				box.getBoundingClientRect();
				await document.fonts.ready;
				const base = 100;
				box.style.fontSize = `${base}px`;
				const { width, height } = box.getBoundingClientRect();
				const fit = Math.min(
					(props.width * 0.9) / width,
					(props.height * 0.5) / height,
					1.6,
				);
				box.style.fontSize = `${base * fit}px`;
				requestAnimationFrame(() => props.onReady());
			})
			.catch((error: unknown) => {
				box.textContent = String(error);
			});
	});

	return (
		<div
			class="flex items-center justify-center"
			style={{
				width: `${props.width}px`,
				height: `${props.height}px`,
				background: colours.background,
			}}
		>
			<div
				ref={boxRef}
				// The gradient shows through the glyphs only, as on the canvas scenes.
				style={{
					"line-height": "1",
					"white-space": "nowrap",
					color: "transparent",
					"background-image": `linear-gradient(90deg, ${colours.from}, ${colours.to})`,
					"background-clip": "text",
					"-webkit-background-clip": "text",
				}}
			/>
		</div>
	);
}
