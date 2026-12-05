import type { RoutePoint } from "../types/stats";
import { formatVisitDateShort } from "./formatVisitDate";

// Más etiquetas no caben en la diapositiva del móvil sin taparse
const MAX_CHAPTERS = 5;

export interface RouteChapter {
	// Posición en la ruta de la parada con la que empieza el tramo
	index: number;
	// "México" (si la ruta cruza países) o el nombre del lugar (si es toda en uno)
	label: string;
	// "jun 2026" o "2026", según la precisión de la fecha
	date: string;
}

/*
 * Tramos de la ruta para etiquetarla: cada país, en el momento en que se llega a él por primera
 * vez (volver a casa entre viaje y viaje no repite la etiqueta). Si todo el periodo es en un solo
 * país, cada lugar. Si salen más de los que caben, se toma una muestra repartida, siempre con el
 * primero y el último.
 */
export function routeChapters(
	route: RoutePoint[],
	countryName: (code: string) => string,
): RouteChapter[] {
	const countries = new Set(route.map((point) => point.countryCode));
	const byCountry = countries.size > 1;
	const keyOf = (point: RoutePoint): string =>
		byCountry && point.countryCode ? point.countryCode : `place-${point.placeId}`;

	const seen = new Set<string>();
	const chapters: RouteChapter[] = [];
	route.forEach((point, index) => {
		const key = keyOf(point);
		if (seen.has(key)) {
			return;
		}
		seen.add(key);
		chapters.push({
			index,
			label: byCountry && point.countryCode ? countryName(point.countryCode) : point.name,
			date: formatVisitDateShort(point.visitDate, point.datePrecision),
		});
	});

	return chapters.length <= MAX_CHAPTERS
		? chapters
		: Array.from(
				{ length: MAX_CHAPTERS },
				(_, slot) => chapters[Math.round((slot * (chapters.length - 1)) / (MAX_CHAPTERS - 1))],
			);
}
