import type { MarkerShape } from "../types/trip";

/*
 * Dibujo de la chincheta en SVG. Lo usan el mapa (como icono de OpenLayers) y la interfaz
 * (leyenda, lista de viajes, selector de forma) como <img>, así que se ven idénticas.
 */

// Paleta para elegir rápido; en el formulario también se puede poner cualquier color
export const MARKER_COLORS = [
	"#e0381f",
	"#f08a24",
	"#f2b705",
	"#3a9a4a",
	"#1f9e9a",
	"#2f6fd6",
	"#5b4bc4",
	"#d94c8a",
	"#8a5a3c",
	"#4a4a52",
] as const;

export const MARKER_SHAPES: readonly MarkerShape[] = [
	"CIRCLE",
	"SQUARE",
	"DIAMOND",
	"TRIANGLE",
	"HEXAGON",
];

export const MARKER_SHAPE_LABELS: Record<MarkerShape, string> = {
	CIRCLE: "Círculo",
	SQUARE: "Cuadrado",
	DIAMOND: "Rombo",
	TRIANGLE: "Triángulo",
	HEXAGON: "Hexágono",
};

// Lugares sin viaje: la chincheta amarilla de siempre
// Estilo n-ésimo: primero todos los colores con la primera forma, luego con la segunda...
export function nthMarkerStyle(index: number): { color: string; markerShape: MarkerShape } {
	return {
		color: MARKER_COLORS[index % MARKER_COLORS.length],
		markerShape: MARKER_SHAPES[Math.floor(index / MARKER_COLORS.length) % MARKER_SHAPES.length],
	};
}

export const DEFAULT_MARKER = { color: "#f2b705", shape: "CIRCLE" } as const;

export interface MarkerOptions {
	color: string;
	shape: MarkerShape;
	// Wishlist: cabeza hueca
	hollow?: boolean;
	// Solo visitas previstas: hueca y con borde discontinuo, "aún por revelar"
	planned?: boolean;
	// Favorito: estrellita roja encima
	favorite?: boolean;
	selected?: boolean;
}

export const MARKER_WIDTH = 34;
export const MARKER_HEIGHT = 46;
// Punta de la aguja: el punto exacto del lugar (ancla del icono)
export const NEEDLE_TIP: [number, number] = [9, 44];

const INK = "#16161a";
const FAVORITE_RED = "#e0381f";
// Centro y radio de la cabeza
const CX = 17;
const CY = 16;
const R = 10;

// Mezcla con negro para la sombra del degradado ("#rrggbb", 0..1)
function darken(hex: string, amount: number): string {
	const value = Number.parseInt(hex?.slice(1), 16);
	const channel = (shift: number): string =>
		Math.round(((value >> shift) & 255) * (1 - amount))
			.toString(16)
			.padStart(2, "0");
	return `#${channel(16)}${channel(8)}${channel(0)}`;
}

function polygon(sides: number, radius: number, rotationDeg: number): string {
	return Array.from({ length: sides }, (_, index) => {
		const angle = ((rotationDeg + (360 / sides) * index) * Math.PI) / 180;
		return `${(CX + radius * Math.cos(angle)).toFixed(2)},${(CY + radius * Math.sin(angle)).toFixed(2)}`;
	}).join(" ");
}

// Cada forma con un tamaño que "pesa" visualmente lo mismo que el círculo
function headShape(shape: MarkerShape, attributes: string): string {
	switch (shape) {
		case "CIRCLE":
			return `<circle cx="${CX}" cy="${CY}" r="${R}" ${attributes}/>`;
		case "SQUARE":
			return `<rect x="${CX - 8.8}" y="${CY - 8.8}" width="17.6" height="17.6" rx="2.5" ${attributes}/>`;
		case "DIAMOND":
			return `<polygon points="${polygon(4, 11.5, -90)}" stroke-linejoin="round" ${attributes}/>`;
		case "TRIANGLE":
			return `<polygon points="${polygon(3, 12, -90)}" stroke-linejoin="round" ${attributes}/>`;
		case "HEXAGON":
			return `<polygon points="${polygon(6, 10.5, -90)}" stroke-linejoin="round" ${attributes}/>`;
	}
}

function starPoints(cx: number, cy: number, outer: number, inner: number): string {
	return Array.from({ length: 10 }, (_, index) => {
		const radius = index % 2 === 0 ? outer : inner;
		const angle = ((-90 + 36 * index) * Math.PI) / 180;
		return `${(cx + radius * Math.cos(angle)).toFixed(2)},${(cy + radius * Math.sin(angle)).toFixed(2)}`;
	}).join(" ");
}

export function markerSvg({
	color,
	shape,
	hollow = false,
	planned = false,
	favorite = false,
	selected = false,
}: MarkerOptions): string {
	const shade = darken(color, 0.45);
	const isHollow = hollow || planned;
	const stroke = selected ? INK : isHollow ? color : shade;
	const strokeWidth = selected ? 1.75 : isHollow ? 2.5 : 0.75;
	const fill = isHollow ? "#ffffff" : "url(#head)";
	const dash = planned ? ` stroke-dasharray="3.2 2.4"` : "";
	const star = favorite
		? `<polygon points="${starPoints(27, 6.5, 6, 2.6)}" fill="${FAVORITE_RED}" stroke="#ffffff" stroke-width="1.2" stroke-linejoin="round"/>`
		: "";

	return `<svg xmlns="http://www.w3.org/2000/svg" width="${MARKER_WIDTH}" height="${MARKER_HEIGHT}" viewBox="0 0 ${MARKER_WIDTH} ${MARKER_HEIGHT}">
	<defs>
		<radialGradient id="head" cx="0.35" cy="0.3" r="0.8">
			<stop offset="0" stop-color="#ffffff" stop-opacity="0.9"/>
			<stop offset="0.2" stop-color="${color}"/>
			<stop offset="1" stop-color="${shade}"/>
		</radialGradient>
	</defs>
	<ellipse cx="9" cy="44" rx="3.5" ry="1.3" fill="#000" opacity="0.28"/>
	<path d="M14.6 24 L9 44" stroke="#7b7e84" stroke-width="1.8" stroke-linecap="round"/>
	<path d="M14.2 24.5 L9.4 42" stroke="#e4e6e9" stroke-width="0.6" stroke-linecap="round"/>
	${headShape(shape, `fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}"${dash}`)}
	${star}
</svg>`;
}

export function markerDataUri(options: MarkerOptions): string {
	return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markerSvg(options))}`;
}
