import type { UserLocation } from "../hooks/useGeolocation";
import type { Place } from "../types/place";
import { distanceKm } from "./distanceKm";

// Por debajo de esta distancia se considera "el mismo sitio" aunque el GPS sea muy preciso
const MIN_RADIUS_KM = 0.1;

export interface NearbyPlace {
	place: Place;
	distanceKm: number;
}

// El lugar más cercano dentro del radio de búsqueda. El radio crece con la imprecisión del GPS
// (dentro de un edificio puede ser de decenas de metros): así no se propone crear un duplicado
// de un lugar que probablemente es este
export function findNearbyPlace(places: Place[], location: UserLocation): NearbyPlace | null {
	const radiusKm = Math.max(MIN_RADIUS_KM, location.accuracy / 1000);
	let nearest: NearbyPlace | null = null;
	for (const place of places) {
		const distance = distanceKm(location, place);
		if (distance <= radiusKm && (nearest === null || distance < nearest.distanceKm)) {
			nearest = { place, distanceKm: distance };
		}
	}
	return nearest;
}
