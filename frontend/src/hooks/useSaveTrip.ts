import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { UseMutationResult } from "@tanstack/react-query";
import { createTrip, updateTrip } from "../api/trips";
import type { Trip, TripRequest } from "../types/trip";
import { TRIPS_QUERY_KEY } from "./useTrips";

// tripId null = alta; con id = edición
export function useSaveTrip(tripId: number | null): UseMutationResult<Trip, Error, TripRequest> {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: (request: TripRequest) =>
			tripId === null ? createTrip(request) : updateTrip(tripId, request),
		// Solo cambian los viajes: las chinchetas leen color y forma de ahí
		onSuccess: () => queryClient.invalidateQueries({ queryKey: TRIPS_QUERY_KEY }),
	});
}
