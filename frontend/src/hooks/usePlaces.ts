import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import { fetchPlaces } from "../api/places";
import type { Place } from "../types/place";

export const PLACES_QUERY_KEY = ["places"] as const;
export function usePlaces(): UseQueryResult<Place[], Error> {
	return useQuery({
		queryKey: PLACES_QUERY_KEY,
		queryFn: fetchPlaces,
	});
}
