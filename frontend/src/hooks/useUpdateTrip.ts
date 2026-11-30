import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { UseMutationResult } from "@tanstack/react-query";
import { updateTrip } from "../api/trips";
import type { Trip, TripRequest } from "../types/trip";
import { TRIPS_QUERY_KEY } from "./useTrips";

export function useUpdateTrip(tripId: number): UseMutationResult<Trip, Error, TripRequest> {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: (request: TripRequest) => updateTrip(tripId, request),
		// Solo cambian los viajes: las chinchetas leen color y forma de ahí
		onSuccess: () => queryClient.invalidateQueries({ queryKey: TRIPS_QUERY_KEY }),
	});
}
