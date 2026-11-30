import { useQuery } from "@tanstack/react-query";
import type { UseQueryResult } from "@tanstack/react-query";
import { fetchTrips } from "../api/trips";
import type { Trip } from "../types/trip";

export const TRIPS_QUERY_KEY = ["trips"];

export function useTrips(): UseQueryResult<Trip[], Error> {
	return useQuery({ queryKey: TRIPS_QUERY_KEY, queryFn: fetchTrips });
}
