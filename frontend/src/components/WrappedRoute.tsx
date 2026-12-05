import type { CSSProperties, JSX } from "react";
import type { RoutePoint } from "../types/stats";
import { routeChapters } from "../utils/routeChapters";
import styles from "./Wrapped.module.css";

// Lienzo del dibujo (unidades del SVG); se escala con la diapositiva
const WIDTH = 260;
const HEIGHT = 200;
const PADDING = 16;
// Si todas las paradas están muy juntas (una sola ciudad), no se amplía más que esto (≈ 5 km),
// para que la ruta no se vea como un garabato gigante
const MIN_SPAN = 0.0008;
// La línea se dibuja en este tiempo tras este retraso (mismos valores que en el CSS)
const DRAW_DELAY_MS = 300;
const DRAW_DURATION_MS = 3200;

const COUNTRY_NAMES = new Intl.DisplayNames(["es"], { type: "region" });
const countryName = (code: string): string => COUNTRY_NAMES.of(code) ?? code;

interface Projected {
	x: number;
	y: number;
}

// Mercator (como el mapa): x es la longitud tal cual y la y estira las latitudes altas.
// Sale en "unidades" (radianes); luego se encaja en el lienzo
function mercator({ latitude, longitude }: RoutePoint): Projected {
	const lat = (latitude * Math.PI) / 180;
	return {
		x: (longitude * Math.PI) / 180,
		y: Math.log(Math.tan(Math.PI / 4 + lat / 2)),
	};
}

// Encaja las paradas en el lienzo manteniendo las proporciones y centradas
function fitToCanvas(points: RoutePoint[]): Projected[] {
	const projected = points.map(mercator);
	const xs = projected.map((point) => point.x);
	const ys = projected.map((point) => point.y);
	const minX = Math.min(...xs);
	const maxX = Math.max(...xs);
	const minY = Math.min(...ys);
	const maxY = Math.max(...ys);
	const spanX = Math.max(maxX - minX, MIN_SPAN);
	const spanY = Math.max(maxY - minY, MIN_SPAN);
	const scale = Math.min((WIDTH - PADDING * 2) / spanX, (HEIGHT - PADDING * 2) / spanY);
	const offsetX = (WIDTH - (maxX - minX) * scale) / 2;
	const offsetY = (HEIGHT - (maxY - minY) * scale) / 2;
	return projected.map((point) => ({
		x: offsetX + (point.x - minX) * scale,
		// En el SVG la y crece hacia abajo: el norte arriba
		y: offsetY + (maxY - point.y) * scale,
	}));
}

// Fracción de la línea (0 a 1) recorrida al llegar a cada parada: así cada etiqueta aparece
// justo cuando la línea pasa por su punto
function progressAlong(points: Projected[]): number[] {
	const cumulative = [0];
	for (let index = 1; index < points.length; index++) {
		const previous = points[index - 1];
		const point = points[index];
		cumulative.push(cumulative[index - 1] + Math.hypot(point.x - previous.x, point.y - previous.y));
	}
	const total = cumulative[cumulative.length - 1] || 1;
	return cumulative.map((length) => length / total);
}

const round = (value: number): number => Math.round(value * 10) / 10;

/*
 * La ruta del periodo: las paradas en orden, unidas por una línea que se dibuja sola al
 * aparecer la diapositiva (pathLength=1 y la animación del trazo van en el CSS). Los tramos
 * llevan un número en el dibujo y, debajo, su fecha y su sitio ("JUN 2026 · México"), que
 * aparecen cuando la línea llega a ellos.
 * Sin mapa de fondo: es un dibujo, no un mapa; la forma del recorrido es lo que cuenta.
 */
function WrappedRoute({ route }: { route: RoutePoint[] }): JSX.Element {
	const points = fitToCanvas(route);
	const progress = progressAlong(points);
	const chapters = routeChapters(route, countryName);
	const path = points
		.map((point, index) => `${index === 0 ? "M" : "L"}${round(point.x)} ${round(point.y)}`)
		.join(" ");
	const first = points[0];
	const last = points[points.length - 1];
	// Retraso de cada tramo como variable CSS (la animación la pone el CSS)
	const delayStyle = (index: number): CSSProperties =>
		({
			"--reveal-delay": `${Math.round(DRAW_DELAY_MS + progress[index] * DRAW_DURATION_MS)}ms`,
		}) as CSSProperties;

	return (
		<div className={styles.routeWrap}>
			<svg
				className={styles.route}
				viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
				role="img"
				aria-label={`Ruta de ${route.length} paradas`}
			>
				<path className={styles.routeLine} d={path} pathLength={1} />
				{points.map((point, index) => (
					<circle
						key={index}
						className={styles.routeStop}
						cx={round(point.x)}
						cy={round(point.y)}
						r={1.8}
					/>
				))}
				<circle className={styles.routeStart} cx={round(first.x)} cy={round(first.y)} r={4} />
				<circle className={styles.routeEnd} cx={round(last.x)} cy={round(last.y)} r={4} />
				{chapters.map((chapter, order) => {
					const point = points[chapter.index];
					return (
						<g key={chapter.index} className={styles.routeMarker} style={delayStyle(chapter.index)}>
							<circle cx={round(point.x)} cy={round(point.y)} r={7} />
							<text x={round(point.x)} y={round(point.y)} dy="0.35em">
								{order + 1}
							</text>
						</g>
					);
				})}
			</svg>

			<ol className={styles.routeLegend}>
				{chapters.map((chapter, order) => (
					<li key={chapter.index} style={delayStyle(chapter.index)}>
						<span className={styles.routeNumber}>{order + 1}</span>
						<span className={styles.routeDate}>{chapter.date}</span>
						<span className={styles.routePlace}>{chapter.label}</span>
					</li>
				))}
			</ol>
		</div>
	);
}

export default WrappedRoute;
