import type { Place } from "../types/place";

export async function fetchPlaces(): Promise<Place[]> {
	const response = await fetch("/api/places");
	if (!response.ok) {
		throw new Error(`Error al cargar los lugares: ${response.status}`);
	}

	return (await response.json()) as Place[];
}
