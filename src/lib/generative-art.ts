import { byMode, currentMode } from "~/lib/catppuccin";
import { mulberry32, type Rng } from "~/lib/rng";
import type { SceneSize } from "~/lib/thumbnail-scene";

export const generativeStyles = [
	"dither",
	"flow",
	"truchet",
	"harmonograph",
	"ridgelines",
	"voronoi",
] as const;
export type GenerativeStyle = (typeof generativeStyles)[number];

export type GenerativeSceneOptions = {
	seed?: number;
	/** Defaults to one of the styles, picked by the seed. */
	style?: GenerativeStyle;
};

/** Roles picked from the site's Catppuccin palette (lib/catppuccin.ts), per theme. */
const palettes = byMode((c) => ({
	background: c.base,
	nodes: [c.blue, c.sapphire, c.teal, c.lavender],
	pulse: c.mauve,
	link: c.overlay0,
}));

type Palette = (typeof palettes)["light" | "dark"];

const TAU = Math.PI * 2;

/** 8x8 Bayer matrix, values 0 to 63: the thresholds for ordered dithering. */
const BAYER = [
	[0, 32, 8, 40, 2, 34, 10, 42],
	[48, 16, 56, 24, 50, 18, 58, 26],
	[12, 44, 4, 36, 14, 46, 6, 38],
	[60, 28, 52, 20, 62, 30, 54, 22],
	[3, 35, 11, 43, 1, 33, 9, 41],
	[51, 19, 59, 27, 49, 17, 57, 25],
	[15, 47, 7, 39, 13, 45, 5, 37],
	[63, 31, 55, 23, 61, 29, 53, 21],
] as const;

/** A gradient from one corner towards the other, turned into dots by ordered dithering. */
function dither(
	ctx: CanvasRenderingContext2D,
	{ width, height }: SceneSize,
	palette: Palette,
	rng: Rng,
) {
	const block = 5;
	const angle = rng() * TAU;
	const dx = Math.cos(angle);
	const dy = Math.sin(angle);
	const reach = Math.abs(dx) * width + Math.abs(dy) * height;
	const color = palette.nodes[
		Math.floor(rng() * palette.nodes.length)
	] as string;

	ctx.fillStyle = color;
	for (let y = 0; y < height; y += block) {
		for (let x = 0; x < width; x += block) {
			// How far along the gradient this block is, 0 to 1.
			const t = ((x - width / 2) * dx + (y - height / 2) * dy) / reach + 0.5;
			const threshold =
				((BAYER[(y / block) % 8]?.[(x / block) % 8] ?? 0) + 0.5) / 64;
			if (t > threshold) ctx.fillRect(x, y, block, block);
		}
	}
}

/** Smooth value noise on a lattice of seeded random values, 0 to 1. */
function noise(rng: Rng) {
	const size = 32;
	const lattice = Array.from({ length: size * size }, rng);
	const at = (x: number, y: number) =>
		lattice[
			(((y % size) + size) % size) * size + (((x % size) + size) % size)
		] as number;
	const smooth = (t: number) => t * t * (3 - 2 * t);
	return (x: number, y: number) => {
		const x0 = Math.floor(x);
		const y0 = Math.floor(y);
		const tx = smooth(x - x0);
		const ty = smooth(y - y0);
		const top = at(x0, y0) * (1 - tx) + at(x0 + 1, y0) * tx;
		const bottom = at(x0, y0 + 1) * (1 - tx) + at(x0 + 1, y0 + 1) * tx;
		return top * (1 - ty) + bottom * ty;
	};
}

/** Lines that start at random points and follow a smooth, noisy field of directions. */
function flow(
	ctx: CanvasRenderingContext2D,
	{ width, height }: SceneSize,
	palette: Palette,
	rng: Rng,
) {
	const field = noise(rng);
	const scale = 0.006;
	ctx.lineWidth = 1.6;
	ctx.lineCap = "round";
	for (let line = 0; line < 420; line++) {
		let x = rng() * width;
		let y = rng() * height;
		ctx.strokeStyle = palette.nodes[line % palette.nodes.length] as string;
		ctx.globalAlpha = 0.35 + rng() * 0.5;
		ctx.beginPath();
		ctx.moveTo(x, y);
		for (let i = 0; i < 70; i++) {
			const angle = field(x * scale, y * scale) * TAU * 2;
			x += Math.cos(angle) * 3;
			y += Math.sin(angle) * 3;
			ctx.lineTo(x, y);
		}
		ctx.stroke();
	}
	ctx.globalAlpha = 1;
}

/** Square tiles, each holding two quarter-circle arcs turned a random way, which join into loops. */
function truchet(
	ctx: CanvasRenderingContext2D,
	{ width, height }: SceneSize,
	palette: Palette,
	rng: Rng,
) {
	const tile = 45;
	ctx.lineWidth = 5;
	ctx.lineCap = "butt";
	for (let row = 0; row * tile < height; row++) {
		for (let col = 0; col * tile < width; col++) {
			const x = col * tile;
			const y = row * tile;
			const flipped = rng() < 0.5;
			ctx.strokeStyle = (palette.nodes[(row + col) % 2] ??
				palette.link) as string;
			// Arcs centred on opposite corners; flipping swaps which pair of corners.
			const corners: [number, number, number][] = flipped
				? [
						[x, y, 0],
						[x + tile, y + tile, Math.PI],
					]
				: [
						[x + tile, y, Math.PI / 2],
						[x, y + tile, -Math.PI / 2],
					];
			for (const [cx, cy, from] of corners) {
				ctx.beginPath();
				ctx.arc(cx, cy, tile / 2, from, from + Math.PI / 2);
				ctx.stroke();
			}
		}
	}
}

/** A pendulum drawing machine: two damped sine waves per axis, traced as one fading curve. */
function harmonograph(
	ctx: CanvasRenderingContext2D,
	{ width, height }: SceneSize,
	palette: Palette,
	rng: Rng,
) {
	// Near-integer frequency ratios keep the figure looping; the detune makes it drift.
	const pendulum = () => ({
		frequency: 1 + Math.floor(rng() * 3) + (rng() - 0.5) * 0.02,
		phase: rng() * TAU,
		damping: 0.002 + rng() * 0.002,
	});
	const axis = [pendulum(), pendulum()];
	const yAxis = [pendulum(), pendulum()];
	const wave = (ps: typeof axis, t: number) =>
		ps.reduce(
			(sum, p) =>
				sum + Math.sin(p.frequency * t + p.phase) * Math.exp(-p.damping * t),
			0,
		) / ps.length;

	const steps = 12000;
	const step = 0.05;
	const chunk = 600;
	ctx.lineWidth = 1.2;
	ctx.lineJoin = "round";
	for (let start = 0; start < steps; start += chunk) {
		ctx.strokeStyle = palette.nodes[
			(start / chunk) % palette.nodes.length
		] as string;
		ctx.globalAlpha = 0.85 - (0.5 * start) / steps;
		ctx.beginPath();
		for (let i = start; i <= Math.min(start + chunk, steps); i++) {
			const t = i * step;
			const x = width / 2 + wave(axis, t) * width * 0.44;
			const y = height / 2 + wave(yAxis, t) * height * 0.44;
			if (i === start) ctx.moveTo(x, y);
			else ctx.lineTo(x, y);
		}
		ctx.stroke();
	}
	ctx.globalAlpha = 1;
}

/** Stacked noisy lines, each filled underneath so it hides the ridges behind it. */
function ridgelines(
	ctx: CanvasRenderingContext2D,
	{ width, height }: SceneSize,
	palette: Palette,
	rng: Rng,
) {
	const field = noise(rng);
	const rows = 22;
	const marginX = width * 0.12;
	const top = height * 0.2;
	const gap = (height * 0.72) / rows;
	const peak = height * 0.22;
	ctx.lineWidth = 1.6;
	ctx.lineJoin = "round";
	for (let row = 0; row < rows; row++) {
		const baseline = top + row * gap;
		const ridge = new Path2D();
		ridge.moveTo(marginX, baseline);
		for (let x = marginX; x <= width - marginX; x += 3) {
			// 0 at the edges, 1 in the middle: the peaks gather in the centre.
			const u = (x - marginX) / (width - 2 * marginX);
			const envelope = Math.exp(-((u - 0.5) ** 2) / 0.03);
			const lift = field(x * 0.02, row * 0.6) ** 3 * envelope;
			ridge.lineTo(x, baseline - lift * peak);
		}
		const below = new Path2D(ridge);
		below.lineTo(width - marginX, height);
		below.lineTo(marginX, height);
		below.closePath();
		ctx.fillStyle = palette.background;
		ctx.fill(below);
		ctx.strokeStyle = palette.nodes[row % palette.nodes.length] as string;
		ctx.stroke(ridge);
	}
}

type Point = [number, number];

/** Seeded points split the canvas into cells, each the area nearest its point. */
function voronoi(
	ctx: CanvasRenderingContext2D,
	{ width, height }: SceneSize,
	palette: Palette,
	rng: Rng,
) {
	// A jittered grid spreads the points more evenly than pure randomness.
	const cell = height / 4;
	const sites: Point[] = [];
	for (let y = 0; y < height; y += cell) {
		for (let x = 0; x < width; x += cell) {
			sites.push([x + rng() * cell, y + rng() * cell]);
		}
	}

	ctx.lineWidth = height * 0.012;
	ctx.lineJoin = "round";
	ctx.strokeStyle = palette.background;
	for (const site of sites) {
		// Start from the whole canvas and cut away the half nearer each other point.
		let polygon: Point[] = [
			[0, 0],
			[width, 0],
			[width, height],
			[0, height],
		];
		for (const other of sites) {
			if (other === site) continue;
			polygon = clipCloser(polygon, site, other);
		}
		ctx.globalAlpha = 0.3 + rng() * 0.6;
		ctx.fillStyle = palette.nodes[
			Math.floor(rng() * palette.nodes.length)
		] as string;
		ctx.beginPath();
		for (const [x, y] of polygon) ctx.lineTo(x, y);
		ctx.closePath();
		ctx.fill();
		ctx.globalAlpha = 1;
		ctx.stroke();
	}
}

/** The part of a convex polygon closer to `a` than to `b` (Sutherland–Hodgman against their bisector). */
function clipCloser(polygon: Point[], a: Point, b: Point): Point[] {
	const nx = b[0] - a[0];
	const ny = b[1] - a[1];
	const offset = (nx * (a[0] + b[0])) / 2 + (ny * (a[1] + b[1])) / 2;
	// Negative inside: on a's side of the bisector.
	const side = ([x, y]: Point) => x * nx + y * ny - offset;
	const out: Point[] = [];
	for (let i = 0; i < polygon.length; i++) {
		const p = polygon[i] as Point;
		const q = polygon[(i + 1) % polygon.length] as Point;
		const sp = side(p);
		const sq = side(q);
		if (sp <= 0) out.push(p);
		if (sp < 0 !== sq < 0) {
			const t = sp / (sp - sq);
			out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
		}
	}
	return out;
}

const styles: Record<
	GenerativeStyle,
	(
		ctx: CanvasRenderingContext2D,
		size: SceneSize,
		palette: Palette,
		rng: Rng,
	) => void
> = { dither, flow, truchet, harmonograph, ridgelines, voronoi };

/** Seeded abstract art in the site's palette: the picture for an entry with nothing of its own yet. */
export function drawGenerativeScene(
	ctx: CanvasRenderingContext2D,
	size: SceneSize,
	{ seed = 1, style }: GenerativeSceneOptions,
) {
	const palette = palettes[currentMode()];
	const rng = mulberry32(seed);
	const chosen =
		style ??
		(generativeStyles[seed % generativeStyles.length] as GenerativeStyle);

	ctx.fillStyle = palette.background;
	ctx.fillRect(0, 0, size.width, size.height);
	styles[chosen](ctx, size, palette, rng);
}

/** A dot inside a circle, the old symbol for the self. */
export function drawCircumpunct(
	ctx: CanvasRenderingContext2D,
	size: SceneSize,
) {
	const palette = palettes[currentMode()];
	const radius = size.height * 0.3;

	ctx.fillStyle = palette.background;
	ctx.fillRect(0, 0, size.width, size.height);
	ctx.strokeStyle = palette.nodes[0] as string;
	ctx.lineWidth = size.height * 0.03;
	ctx.beginPath();
	ctx.arc(size.width / 2, size.height / 2, radius, 0, TAU);
	ctx.stroke();
	ctx.fillStyle = palette.pulse;
	ctx.beginPath();
	ctx.arc(size.width / 2, size.height / 2, radius * 0.16, 0, TAU);
	ctx.fill();
}

export type GlyphSceneOptions = {
	/** The characters to show, e.g. a project's name in its own script. */
	text: string;
	/** CSS font style and weight, e.g. `italic 500`. */
	style?: string;
	/** CSS font families. The default puts Mincho (serif) faces first, for brush-like
	 * strokes in Japanese; any CJK font will do. */
	family?: string;
};

/** A word set large and centred, shaded from the palette's blue to its mauve. */
export function drawGlyph(
	ctx: CanvasRenderingContext2D,
	size: SceneSize,
	{
		text,
		style = "600",
		family = '"Hiragino Mincho ProN", "Yu Mincho", "Noto Serif CJK JP", "Noto Serif JP", serif',
	}: GlyphSceneOptions,
) {
	const palette = palettes[currentMode()];
	const fontSize = size.height * 0.5;

	ctx.fillStyle = palette.background;
	ctx.fillRect(0, 0, size.width, size.height);
	ctx.font = `${style} ${fontSize}px ${family}`;
	ctx.textAlign = "center";
	ctx.textBaseline = "middle";
	const half = ctx.measureText(text).width / 2;
	const gradient = ctx.createLinearGradient(
		size.width / 2 - half,
		0,
		size.width / 2 + half,
		0,
	);
	gradient.addColorStop(0, palette.nodes[0] as string);
	gradient.addColorStop(1, palette.pulse);
	ctx.fillStyle = gradient;
	ctx.fillText(text, size.width / 2, size.height / 2);
}

/** The flag of Canada's maple leaf, drawn from the base of its stem (bounds -1950..1770 by -4030..0). */
const MAPLE_LEAF =
	"M0 0l-45-863a95 95 0 0 1 111-98l859 151-116-320a65 65 0 0 1 20-73l941-762-212-99a65 65 0 0 1-34-79l186-572-542 115a65 65 0 0 1-73-38l-105-247-423 454a65 65 0 0 1-111-57l204-1052-327 189a65 65 0 0 1-91-27l-332-652-332 652a65 65 0 0 1-91 27l-327-189 204 1052a65 65 0 0 1-111 57l-423-454-105 247a65 65 0 0 1-73 38l-542-115 186 572a65 65 0 0 1-34 79l-212 99 941 762a65 65 0 0 1 20 73l-116 320 859-151a95 95 0 0 1 111 98l-45 863z";

/** A maple leaf, centred and shaded from the palette's blue to its mauve like a glyph. */
export function drawMapleLeaf(ctx: CanvasRenderingContext2D, size: SceneSize) {
	const palette = palettes[currentMode()];
	const scale = (size.height * 0.6) / 4030;

	ctx.fillStyle = palette.background;
	ctx.fillRect(0, 0, size.width, size.height);
	ctx.save();
	// Centre the leaf's bounding box in the frame; the gradient below is in leaf units.
	ctx.translate(size.width / 2 + 90 * scale, size.height / 2 + 2015 * scale);
	ctx.scale(scale, scale);
	const gradient = ctx.createLinearGradient(-1950, 0, 1770, 0);
	gradient.addColorStop(0, palette.nodes[0] as string);
	gradient.addColorStop(1, palette.pulse);
	ctx.fillStyle = gradient;
	// Built here, not at module load: Path2D doesn't exist when the page renders on the server.
	ctx.fill(new Path2D(MAPLE_LEAF));
	ctx.restore();
}

export type MapSceneOptions = { seed?: number };

/** Fractal value noise: a few octaves of `noise`, 0 to roughly 1. */
function fbm(rng: Rng) {
	const octaves = [noise(rng), noise(rng), noise(rng)];
	return (x: number, y: number) =>
		octaves.reduce(
			(sum, layer, i) => sum + layer(x * 2 ** i, y * 2 ** i) / 2 ** (i + 1),
			0,
		) / 0.875;
}

/** Contour segments of `field` at `level` over a grid, by marching squares. */
function isolines(
	field: (x: number, y: number) => number,
	{ width, height }: SceneSize,
	cell: number,
	level: number,
): [Point, Point][] {
	const segments: [Point, Point][] = [];
	const lerp = (a: Point, b: Point, va: number, vb: number): Point => {
		const t = (level - va) / (vb - va);
		return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
	};
	for (let y = 0; y < height; y += cell) {
		for (let x = 0; x < width; x += cell) {
			const c: Point[] = [
				[x, y],
				[x + cell, y],
				[x + cell, y + cell],
				[x, y + cell],
			];
			const v = c.map(([px, py]) => field(px, py));
			const crossings: Point[] = [];
			for (let i = 0; i < 4; i++) {
				const j = (i + 1) % 4;
				const vi = v[i] as number;
				const vj = v[j] as number;
				if (vi < level !== vj < level)
					crossings.push(lerp(c[i] as Point, c[j] as Point, vi, vj));
			}
			if (crossings.length >= 2)
				segments.push([crossings[0] as Point, crossings[1] as Point]);
			if (crossings.length === 4)
				segments.push([crossings[2] as Point, crossings[3] as Point]);
		}
	}
	return segments;
}

/**
 * An abstract map: tinted water, topographic contours of a seeded terrain, and a
 * dashed route between pins. The picture for Travel Nexus.
 */
export function drawMapScene(
	ctx: CanvasRenderingContext2D,
	size: SceneSize,
	{ seed = 7 }: MapSceneOptions,
) {
	const palette = palettes[currentMode()];
	const rng = mulberry32(seed);
	const terrain = fbm(rng);
	const scale = 0.0035;
	const field = (x: number, y: number) => terrain(x * scale, y * scale);
	const sea = 0.42;
	const { width, height } = size;

	ctx.fillStyle = palette.background;
	ctx.fillRect(0, 0, width, height);

	// Water: everything below sea level, filled cell by cell.
	const cell = 6;
	ctx.fillStyle = palette.nodes[1] as string;
	ctx.globalAlpha = 0.16;
	for (let y = 0; y < height; y += cell)
		for (let x = 0; x < width; x += cell)
			if (field(x + cell / 2, y + cell / 2) < sea)
				ctx.fillRect(x, y, cell, cell);

	// Coastline, then contour lines above it, fainter as they climb.
	ctx.lineCap = "round";
	const levels = [sea, 0.5, 0.56, 0.62, 0.68, 0.74];
	levels.forEach((level, i) => {
		ctx.strokeStyle = (i === 0 ? palette.nodes[1] : palette.nodes[2]) as string;
		ctx.globalAlpha = i === 0 ? 0.9 : 0.55 - i * 0.06;
		ctx.lineWidth = i === 0 ? 2.4 : 1.4;
		ctx.beginPath();
		for (const [a, b] of isolines(field, size, 5, level)) {
			ctx.moveTo(a[0], a[1]);
			ctx.lineTo(b[0], b[1]);
		}
		ctx.stroke();
	});

	// Pins on land, joined by a dashed route.
	const pins: Point[] = [];
	for (let tries = 0; pins.length < 4 && tries < 500; tries++) {
		const p: Point = [
			width * (0.15 + 0.7 * (pins.length / 3)) + (rng() - 0.5) * width * 0.08,
			height * (0.25 + rng() * 0.5),
		];
		if (field(p[0], p[1]) > sea + 0.03) pins.push(p);
	}
	ctx.globalAlpha = 1;
	ctx.strokeStyle = palette.pulse;
	ctx.lineWidth = 3;
	ctx.setLineDash([10, 9]);
	ctx.beginPath();
	pins.forEach(([x, y], i) => {
		if (i === 0) ctx.moveTo(x, y);
		else {
			const [px, py] = pins[i - 1] as Point;
			ctx.quadraticCurveTo((px + x) / 2, Math.min(py, y) - 40, x, y);
		}
	});
	ctx.stroke();
	ctx.setLineDash([]);
	for (const [x, y] of pins) {
		ctx.fillStyle = palette.pulse;
		ctx.beginPath();
		ctx.arc(x, y, 11, 0, TAU);
		ctx.fill();
		ctx.fillStyle = palette.background;
		ctx.beginPath();
		ctx.arc(x, y, 4.5, 0, TAU);
		ctx.fill();
	}
}

/**
 * Sophistry's mark, after docs/scripts/make-brand.mjs in its repo: an epicycle trace
 * (a unit circle carrying a 0.55 circle spinning four times the other way), the full
 * curve as a ghost, 80% of it drawn, a dot at the tip, and the two circles that trace it.
 */
export function drawEpicycleScene(
	ctx: CanvasRenderingContext2D,
	size: SceneSize,
) {
	const palette = palettes[currentMode()];
	const { width, height } = size;
	const k = (height * 0.38) / 1.55;
	const cx = width / 2;
	const cy = height / 2;
	const at = (t: number): Point => [
		cx + k * (Math.cos(t) + 0.55 * Math.cos(-4 * t)),
		cy - k * (Math.sin(t) + 0.55 * Math.sin(-4 * t)),
	];
	const steps = 1440;
	const points = Array.from({ length: steps + 1 }, (_, i) =>
		at((i / steps) * TAU),
	);
	// Cumulative arc length, to reveal 80% of the curve by length as the logo does.
	const lengths = [0];
	for (let i = 1; i < points.length; i++) {
		const [ax, ay] = points[i - 1] as Point;
		const [bx, by] = points[i] as Point;
		lengths.push((lengths[i - 1] as number) + Math.hypot(bx - ax, by - ay));
	}
	const total = lengths[lengths.length - 1] as number;
	const end = lengths.findIndex((l) => l >= total * 0.8);
	const tipT = (end / steps) * TAU;
	const [tx, ty] = points[end] as Point;
	const stroke = (from: number, to: number) => {
		ctx.beginPath();
		points.slice(from, to + 1).forEach(([x, y], i) => {
			if (i === 0) ctx.moveTo(x, y);
			else ctx.lineTo(x, y);
		});
		ctx.stroke();
	};

	ctx.fillStyle = palette.background;
	ctx.fillRect(0, 0, width, height);
	ctx.lineJoin = "round";
	ctx.lineCap = "round";

	// The machinery: the carrier circle, the epicycle on it, and the arms.
	const carrier: Point = [cx + k * Math.cos(tipT), cy - k * Math.sin(tipT)];
	ctx.strokeStyle = palette.link;
	ctx.globalAlpha = 0.5;
	ctx.lineWidth = 1.5;
	ctx.beginPath();
	ctx.arc(cx, cy, k, 0, TAU);
	ctx.moveTo(carrier[0] + 0.55 * k, carrier[1]);
	ctx.arc(carrier[0], carrier[1], 0.55 * k, 0, TAU);
	ctx.moveTo(cx, cy);
	ctx.lineTo(carrier[0], carrier[1]);
	ctx.lineTo(tx, ty);
	ctx.stroke();

	// The whole curve as a ghost, then the drawn 80%.
	ctx.strokeStyle = palette.pulse;
	ctx.globalAlpha = 0.28;
	ctx.lineWidth = height * 0.012;
	stroke(0, steps);
	ctx.globalAlpha = 1;
	ctx.lineWidth = height * 0.02;
	stroke(0, end);

	ctx.fillStyle = palette.pulse;
	ctx.beginPath();
	ctx.arc(tx, ty, height * 0.026, 0, TAU);
	ctx.fill();
	ctx.fillStyle = palette.background;
	ctx.beginPath();
	ctx.arc(tx, ty, height * 0.01, 0, TAU);
	ctx.fill();
}

/**
 * An abstract compass rose, turned off north: faint rings and a bezel of
 * ticks around an eight-point star, its north point in the accent colour.
 */
export function drawCompassScene(
	ctx: CanvasRenderingContext2D,
	size: SceneSize,
) {
	const palette = palettes[currentMode()];
	const { width, height } = size;
	const cx = width / 2;
	const cy = height / 2;
	const r = height * 0.4;
	const turn = -TAU / 24;
	const at = (angle: number, radius: number): Point => [
		cx + radius * Math.sin(angle + turn),
		cy - radius * Math.cos(angle + turn),
	];

	ctx.fillStyle = palette.background;
	ctx.fillRect(0, 0, width, height);
	ctx.lineCap = "round";
	ctx.lineJoin = "round";

	// Rings, the inner ones fainter.
	ctx.strokeStyle = palette.link;
	for (const [radius, alpha] of [
		[r, 0.6],
		[r * 0.78, 0.35],
		[r * 0.3, 0.35],
	] as const) {
		ctx.globalAlpha = alpha;
		ctx.lineWidth = 1.5;
		ctx.beginPath();
		ctx.arc(cx, cy, radius, 0, TAU);
		ctx.stroke();
	}

	// The bezel: a tick every 5°, longer every 30° and longest at the cardinals.
	for (let deg = 0; deg < 360; deg += 5) {
		const long = deg % 90 === 0 ? 0.13 : deg % 30 === 0 ? 0.08 : 0.04;
		const angle = (deg / 360) * TAU;
		const [x1, y1] = at(angle, r * 0.97);
		const [x2, y2] = at(angle, r * (0.97 - long));
		ctx.globalAlpha = deg % 30 === 0 ? 0.9 : 0.45;
		ctx.strokeStyle =
			deg % 90 === 0 ? (palette.nodes[0] as string) : palette.link;
		ctx.lineWidth = deg % 90 === 0 ? 2.5 : 1.25;
		ctx.beginPath();
		ctx.moveTo(x1, y1);
		ctx.lineTo(x2, y2);
		ctx.stroke();
	}
	ctx.globalAlpha = 1;

	// A star point: two halves, lit and shaded, from the centre to `length`.
	const point = (
		angle: number,
		length: number,
		halfWidth: number,
		lit: string,
		shade: string,
	) => {
		const tip = at(angle, length);
		const left = at(angle - TAU / 4, halfWidth);
		const right = at(angle + TAU / 4, halfWidth);
		for (const [side, colour] of [
			[left, lit],
			[right, shade],
		] as const) {
			ctx.fillStyle = colour;
			ctx.beginPath();
			ctx.moveTo(cx, cy);
			ctx.lineTo(side[0], side[1]);
			ctx.lineTo(tip[0], tip[1]);
			ctx.closePath();
			ctx.fill();
		}
	};

	// Intercardinal points behind, cardinal points in front, north last.
	for (let i = 0; i < 4; i++) {
		ctx.globalAlpha = 0.75;
		point(
			TAU / 8 + (i * TAU) / 4,
			r * 0.55,
			r * 0.09,
			palette.nodes[2] as string,
			palette.nodes[1] as string,
		);
	}
	ctx.globalAlpha = 1;
	for (let i = 1; i < 4; i++) {
		point(
			(i * TAU) / 4,
			r * 0.86,
			r * 0.13,
			palette.nodes[3] as string,
			palette.nodes[0] as string,
		);
	}
	point(0, r * 0.95, r * 0.13, palette.pulse, palette.link);

	// The pivot.
	ctx.fillStyle = palette.background;
	ctx.beginPath();
	ctx.arc(cx, cy, r * 0.07, 0, TAU);
	ctx.fill();
	ctx.fillStyle = palette.pulse;
	ctx.beginPath();
	ctx.arc(cx, cy, r * 0.035, 0, TAU);
	ctx.fill();
}

/**
 * An agent's loop: a model at the centre, calling the tools on a ring around it (three at
 * once, as tool calls made together run in parallel), and the arrow of the loop that brings
 * their results back.
 */
export function drawAgentScene(ctx: CanvasRenderingContext2D, size: SceneSize) {
	const palette = palettes[currentMode()];
	const { width, height } = size;
	const cx = width / 2;
	const cy = height / 2;
	const r = height * 0.38;
	const tools = 7;
	const active = new Set([0, 2, 3]);
	const turn = -TAU / 4 + TAU / (tools * 2);
	const at = (i: number, radius: number): Point => [
		cx + radius * Math.cos(turn + (i * TAU) / tools),
		cy + radius * Math.sin(turn + (i * TAU) / tools),
	];

	ctx.fillStyle = palette.background;
	ctx.fillRect(0, 0, width, height);
	ctx.lineCap = "round";
	ctx.lineJoin = "round";

	// The outer ring the tools sit on.
	ctx.strokeStyle = palette.link;
	ctx.globalAlpha = 0.35;
	ctx.lineWidth = 1.5;
	ctx.beginPath();
	ctx.arc(cx, cy, r, 0, TAU);
	ctx.stroke();

	// Spokes: faint to the idle tools, bright to the ones being called.
	for (let i = 0; i < tools; i++) {
		const [x, y] = at(i, r);
		const on = active.has(i);
		ctx.globalAlpha = on ? 0.9 : 0.35;
		ctx.strokeStyle = on ? (palette.nodes[i % 4] as string) : palette.link;
		ctx.lineWidth = on ? height * 0.008 : 1.5;
		ctx.setLineDash(on ? [] : [4, 6]);
		ctx.beginPath();
		ctx.moveTo(cx, cy);
		ctx.lineTo(x, y);
		ctx.stroke();
	}
	ctx.setLineDash([]);

	// The loop: most of a circle round the model, ending in an arrowhead.
	const loop = r * 0.5;
	const start = -TAU / 4 + 0.35;
	const end = start + TAU * 0.86;
	ctx.globalAlpha = 1;
	ctx.strokeStyle = palette.pulse;
	ctx.lineWidth = height * 0.018;
	ctx.beginPath();
	ctx.arc(cx, cy, loop, start, end);
	ctx.stroke();
	const tip: Point = [cx + loop * Math.cos(end), cy + loop * Math.sin(end)];
	const ahead = end + Math.PI / 2;
	const head = height * 0.05;
	ctx.fillStyle = palette.pulse;
	ctx.beginPath();
	ctx.moveTo(tip[0] + head * Math.cos(ahead), tip[1] + head * Math.sin(ahead));
	ctx.lineTo(
		tip[0] + head * 0.75 * Math.cos(end),
		tip[1] + head * 0.75 * Math.sin(end),
	);
	ctx.lineTo(
		tip[0] - head * 0.75 * Math.cos(end),
		tip[1] - head * 0.75 * Math.sin(end),
	);
	ctx.closePath();
	ctx.fill();

	// The tools: rings when idle, filled when called.
	for (let i = 0; i < tools; i++) {
		const [x, y] = at(i, r);
		const colour = palette.nodes[i % 4] as string;
		ctx.fillStyle = palette.background;
		ctx.beginPath();
		ctx.arc(x, y, height * 0.045, 0, TAU);
		ctx.fill();
		if (active.has(i)) {
			ctx.fillStyle = colour;
			ctx.fill();
		} else {
			ctx.strokeStyle = colour;
			ctx.globalAlpha = 0.7;
			ctx.lineWidth = 2;
			ctx.stroke();
			ctx.globalAlpha = 1;
		}
	}

	// The model.
	ctx.fillStyle = palette.nodes[0] as string;
	ctx.beginPath();
	ctx.arc(cx, cy, height * 0.075, 0, TAU);
	ctx.fill();
	ctx.fillStyle = palette.background;
	ctx.beginPath();
	ctx.arc(cx, cy, height * 0.03, 0, TAU);
	ctx.fill();
}

/**
 * A forest plot, as an eval's results read: each version's score with its confidence
 * interval against the baseline's, the last clearly better and drawn in the accent colour.
 */
export function drawIntervalsScene(
	ctx: CanvasRenderingContext2D,
	size: SceneSize,
) {
	const palette = palettes[currentMode()];
	const { width, height } = size;
	// Score, then the half-width of its interval, both 0 to 1.
	const rows: [number, number][] = [
		[0.42, 0.1],
		[0.5, 0.13],
		[0.47, 0.07],
		[0.61, 0.09],
		[0.78, 0.07],
	];
	const baseline = 0.45;
	const left = width * 0.17;
	const right = width * 0.83;
	const top = height * 0.2;
	const bottom = height * 0.78;
	const x = (v: number) => left + v * (right - left);
	const y = (i: number) => top + (i / (rows.length - 1)) * (bottom - top);
	const cap = height * 0.04;

	ctx.fillStyle = palette.background;
	ctx.fillRect(0, 0, width, height);
	ctx.lineCap = "round";

	// The axis and its ticks.
	const axis = bottom + height * 0.1;
	ctx.strokeStyle = palette.link;
	ctx.globalAlpha = 0.6;
	ctx.lineWidth = 1.5;
	ctx.beginPath();
	ctx.moveTo(left, axis);
	ctx.lineTo(right, axis);
	for (let t = 0; t <= 10; t++) {
		const tx = x(t / 10);
		ctx.moveTo(tx, axis);
		ctx.lineTo(tx, axis + (t % 5 === 0 ? 10 : 5));
	}
	ctx.stroke();

	// The baseline's score, dashed, top to bottom.
	ctx.globalAlpha = 0.7;
	ctx.setLineDash([6, 7]);
	ctx.beginPath();
	ctx.moveTo(x(baseline), top - height * 0.1);
	ctx.lineTo(x(baseline), axis);
	ctx.stroke();
	ctx.setLineDash([]);
	ctx.globalAlpha = 1;

	rows.forEach(([score, half], i) => {
		const last = i === rows.length - 1;
		const colour = last ? palette.pulse : (palette.nodes[i % 4] as string);
		const ry = y(i);
		ctx.strokeStyle = colour;
		ctx.lineWidth = height * (last ? 0.014 : 0.01);
		ctx.beginPath();
		ctx.moveTo(x(score - half), ry);
		ctx.lineTo(x(score + half), ry);
		for (const end of [score - half, score + half]) {
			ctx.moveTo(x(end), ry - cap / 2);
			ctx.lineTo(x(end), ry + cap / 2);
		}
		ctx.stroke();
		ctx.fillStyle = colour;
		ctx.beginPath();
		ctx.arc(x(score), ry, height * (last ? 0.03 : 0.022), 0, TAU);
		ctx.fill();
	});
}

/** The colours the glyph scenes use, for scenes drawn in HTML instead of on a canvas. */
export function glyphColours() {
	const palette = palettes[currentMode()];
	return {
		background: palette.background,
		from: palette.nodes[0] as string,
		to: palette.pulse,
	};
}
