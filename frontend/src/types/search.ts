import type { MapTarget } from "./geo";

// Resultado de búsqueda ya adaptado a nuestro modelo (independiente de Photon)
export interface SearchResult extends MapTarget {
	id: string;
	name: string;
	description: string;
	city: string | null;
	countryCode: string | null;
}
