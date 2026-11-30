import type { LonLatExtent } from "../types/geo";
import type { SearchResult } from "../types/search";

const PHOTON_URL = "https://photon.komoot.io/api/";
const SEARCH_LIMIT = 5;

// Forma de la respuesta de Photon (GeoJSON); solo tipamos lo que usamos
interface PhotonProperties {
	osm_type: string;
	osm_id: number;
	name?: string;
	city?: string;
	state?: string;
	country?: string;
	countrycode?: string;
	extent?: number[];
}

interface PhotonFeature {
	geometry: { coordinates: [number, number] };
	properties: PhotonProperties;
}

interface PhotonResponse {
	features: PhotonFeature[];
}

// Photon no garantiza el orden de las esquinas: normalizamos a [oeste, sur, este, norte]
function toExtent(extent: number[] | undefined): LonLatExtent | null {
	if (!extent || extent.length !== 4) {
		return null;
	}
	const [lon1, lat1, lon2, lat2] = extent;
	return [Math.min(lon1, lon2), Math.min(lat1, lat2), Math.max(lon1, lon2), Math.max(lat1, lat2)];
}

function toSearchResult(feature: PhotonFeature): SearchResult {
	const { properties } = feature;
	const [longitude, latitude] = feature.geometry.coordinates;
	const name = properties.name ?? "Sin nombre";
	const description = [properties.city, properties.state, properties.country]
		.filter((part) => part && part !== name)
		.join(", ");

	return {
		id: `${properties.osm_type}${properties.osm_id}`,
		name,
		description,
		latitude,
		longitude,
		extent: toExtent(properties.extent),
		city: properties.city ?? null,
		countryCode: properties.countrycode ?? null,
	};
}

export async function searchPlaces(query: string, signal?: AbortSignal): Promise<SearchResult[]> {
	const params = new URLSearchParams({ q: query, limit: String(SEARCH_LIMIT) });
	const response = await fetch(`${PHOTON_URL}?${params}`, { signal });
	if (!response.ok) {
		throw new Error(`Error al buscar (${response.status})`);
	}
	const data = (await response.json()) as PhotonResponse;
	return data.features.map(toSearchResult);
}
