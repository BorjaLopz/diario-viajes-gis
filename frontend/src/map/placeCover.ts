import type { Place } from "../types/place";
import type { MapFilter } from "./placeFilter";

export interface PlaceCover {
	thumbnailUrl: string;
	year: number;
}

/*
 * Portada que enseña un lugar en el mapa según el filtro de año: con un año elegido, la foto de
 * ese año (o null si ese año no tiene fotos: mejor sin foto que con la de otro año); al reproducir
 * la línea de tiempo, la más reciente hasta ese año; sin filtro, la general (la más reciente).
 */
export function coverFor(place: Place, filter: MapFilter): PlaceCover | null {
	if (filter.year === null) {
		return place.coverThumbnailUrl !== null && place.coverYear !== null
			? { thumbnailUrl: place.coverThumbnailUrl, year: place.coverYear }
			: null;
	}
	const year = filter.year;
	// yearCovers viene ordenada por año: se busca desde el final. "?? []": un backend sin
	// desplegar aún no la manda (el front de Netlify se publica antes que el del NUC)
	const match = [...(place.yearCovers ?? [])]
		.reverse()
		.find((cover) => (filter.cumulative ? cover.year <= year : cover.year === year));
	return match ?? null;
}

// Año de una visita a partir de su fecha ISO ("2018-07-01")
export function visitYear(visitDate: string): number {
	return Number(visitDate.slice(0, 4));
}
