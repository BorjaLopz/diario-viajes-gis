import { Circle, Fill, Stroke, Style, Text } from "ol/style";

/*
 * Grupo de chinchetas cercanas: un disco de tinta con el número de lugares, con el borde
 * amarillo Kodachrome de la selección. Crece un poco con el número para que se lea de un
 * vistazo dónde hay más.
 */

const INK = "#16161a";
const CREAM = "#f7f6f2";
const YELLOW = "#f2b705";
const MIN_RADIUS = 15;
const MAX_RADIUS = 24;
// Grupos apagados por el filtro: como las chinchetas apagadas, contexto detrás
const DIMMED_OPACITY = 0.35;

// Radio según el número de lugares: logarítmico, para que 200 no sea gigante al lado de 3
function radiusFor(count: number): number {
	return Math.min(MAX_RADIUS, MIN_RADIUS + Math.log2(count) * 2);
}

const styleCache = new Map<string, Style>();

export function clusterStyleFor(count: number, dimmed: boolean): Style {
	const key = `${count}-${dimmed}`;
	let style = styleCache.get(key);
	if (!style) {
		const alpha = dimmed ? DIMMED_OPACITY : 1;
		const withAlpha = (hex: string): string =>
			`${hex}${Math.round(alpha * 255)
				.toString(16)
				.padStart(2, "0")}`;
		style = new Style({
			image: new Circle({
				radius: radiusFor(count),
				fill: new Fill({ color: withAlpha(INK) }),
				stroke: new Stroke({ color: withAlpha(YELLOW), width: 2.5 }),
			}),
			text: new Text({
				text: count > 99 ? "99+" : String(count),
				font: "700 13px 'Archivo Variable', system-ui, sans-serif",
				fill: new Fill({ color: withAlpha(CREAM) }),
			}),
			zIndex: dimmed ? -1 : 0,
		});
		styleCache.set(key, style);
	}
	return style;
}
