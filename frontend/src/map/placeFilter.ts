import type { Place } from "../types/place";

/*
 * Filtros del mapa (viaje y año). Los lugares que no encajan no desaparecen: se apagan,
 * para que el mapa siga dando contexto. Solo la reproducción de la línea de tiempo oculta
 * los lugares que aún "no se han visitado".
 */

export interface MapFilter {
	// null = sin filtro
	tripId: number | null;
	year: number | null;
	// Reproducción de la línea de tiempo: se ve lo visitado hasta year, y destaca lo de year
	cumulative: boolean;
}

export type PinVisibility = "normal" | "dimmed" | "hidden";

export const NO_FILTER: MapFilter = { tripId: null, year: null, cumulative: false };

export function pinVisibility(place: Place, filter: MapFilter): PinVisibility {
	if (filter.year !== null && filter.cumulative) {
		// visitYears viene ordenada: la primera es la de la primera visita
		const firstYear = place.visitYears[0];
		if (firstYear === undefined || firstYear > filter.year) {
			return "hidden";
		}
	}
	const outOfTrip = filter.tripId !== null && !place.tripIds.includes(filter.tripId);
	const outOfYear = filter.year !== null && !place.visitYears.includes(filter.year);
	return outOfTrip || outOfYear ? "dimmed" : "normal";
}
