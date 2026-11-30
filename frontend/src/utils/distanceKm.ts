import type { Coordinates } from "../types/geo";

const EARTH_RADIUS_KM = 6371;

// Distancia aproximada (equirectangular): de sobra precisa para comparar con umbrales de
// pocos kilómetros, y mucho más barata que la fórmula del semiverseno
export function distanceKm(a: Coordinates, b: Coordinates): number {
	const toRad = Math.PI / 180;
	const x = (b.longitude - a.longitude) * toRad * Math.cos(((a.latitude + b.latitude) / 2) * toRad);
	const y = (b.latitude - a.latitude) * toRad;
	return Math.sqrt(x * x + y * y) * EARTH_RADIUS_KM;
}
