import type { LonLatExtent } from "../types/geo";
import type { SearchResult } from "../types/search";

const PHOTON_BASE_URL = "https://photon.komoot.io";
const SEARCH_LIMIT = 5;

// Forma de la respuesta de Photon (GeoJSON); solo tipamos lo que usamos
interface PhotonProperties {
	osm_type: string;
	osm_id: number;
	type?: string;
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
	// Si el resultado es la propia ciudad, Photon la pone en name y no en city
	const city = properties.city ?? (properties.type === "city" ? (properties.name ?? null) : null);

	return {
		id: `${properties.osm_type}${properties.osm_id}`,
		name,
		description,
		latitude,
		longitude,
		extent: toExtent(properties.extent),
		city,
		countryCode: properties.countrycode ?? null,
	};
}

async function fetchPhoton(url: string, signal?: AbortSignal): Promise<PhotonResponse> {
	const response = await fetch(url, { signal });
	if (!response.ok) {
		throw new Error(`Error al consultar Photon (${response.status})`);
	}
	return (await response.json()) as PhotonResponse;
}

export async function searchPlaces(query: string, signal?: AbortSignal): Promise<SearchResult[]> {
	const params = new URLSearchParams({ q: query, limit: String(SEARCH_LIMIT) });
	const data = await fetchPhoton(`${PHOTON_BASE_URL}/api/?${params}`, signal);
	return data.features.map(toSearchResult);
}

// Sitio más cercano a unas coordenadas; null si no hay nada (p. ej. en mitad del mar)
export async function reverseGeocode(
	latitude: number,
	longitude: number,
	signal?: AbortSignal,
): Promise<SearchResult | null> {
	const params = new URLSearchParams({ lat: String(latitude), lon: String(longitude) });
	const data = await fetchPhoton(`${PHOTON_BASE_URL}/reverse?${params}`, signal);
	const [nearest] = data.features;
	return nearest ? toSearchResult(nearest) : null;
}
