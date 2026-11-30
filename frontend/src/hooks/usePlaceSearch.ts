import { useQuery } from "@tanstack/react-query";
import type { UseQueryResult } from "@tanstack/react-query";
import { searchPlaces } from "../api/photon";
import type { SearchResult } from "../types/search";

const MIN_QUERY_LENGTH = 3;

export function usePlaceSearch(query: string): UseQueryResult<SearchResult[], Error> {
	const trimmedQuery = query.trim();

	return useQuery({
		queryKey: ["placeSearch", trimmedQuery],
		// TanStack aborta con este signal las peticiones que se quedan obsoletas
		queryFn: ({ signal }) => searchPlaces(trimmedQuery, signal),
		enabled: trimmedQuery.length >= MIN_QUERY_LENGTH,
		// Un "Valencia" de hace 5 minutos sigue siendo válido: no repetir la petición
		staleTime: Infinity,
	});
}
