import { skipToken, useQuery } from "@tanstack/react-query";
import type { UseQueryResult } from "@tanstack/react-query";
import { reverseGeocode } from "../api/photon";
import type { Coordinates } from "../types/geo";
import type { SearchResult } from "../types/search";

// coordinates null = no consultar (p. ej. al editar un lugar existente)
export function useReverseGeocode(
	coordinates: Coordinates | null,
): UseQueryResult<SearchResult | null, Error> {
	return useQuery({
		queryKey: ["reverseGeocode", coordinates?.latitude, coordinates?.longitude],
		queryFn: coordinates
			? ({ signal }) => reverseGeocode(coordinates.latitude, coordinates.longitude, signal)
			: skipToken,
		staleTime: Infinity,
	});
}
