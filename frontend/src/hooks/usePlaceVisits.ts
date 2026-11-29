import { useQuery } from "@tanstack/react-query";
import type { UseQueryResult } from "@tanstack/react-query";
import { fetchVisitsByPlace } from "../api/visits";
import type { Visit } from "../types/visit";
import { PLACES_QUERY_KEY } from "./usePlaces";

export function placeVisitsQueryKey(placeId: number): readonly ["places", number, "visits"] {
	return [...PLACES_QUERY_KEY, placeId, "visits"] as const;
}

export function usePlaceVisits(placeId: number): UseQueryResult<Visit[], Error> {
	return useQuery({
		queryKey: placeVisitsQueryKey(placeId),
		queryFn: () => fetchVisitsByPlace(placeId),
	});
}
