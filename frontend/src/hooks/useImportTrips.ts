import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { UseMutationResult } from "@tanstack/react-query";
import { importTrips } from "../api/trips";
import type { TripImportRequest, TripImportResponse } from "../types/trip";
import { PLACES_QUERY_KEY } from "./usePlaces";
import { TRIPS_QUERY_KEY } from "./useTrips";

export function useImportTrips(): UseMutationResult<TripImportResponse, Error, TripImportRequest> {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: importTrips,
		// Lugares (y sus visitas, bajo ["places"]) y viajes cambian a la vez
		onSuccess: () =>
			Promise.all([
				queryClient.invalidateQueries({ queryKey: PLACES_QUERY_KEY }),
				queryClient.invalidateQueries({ queryKey: TRIPS_QUERY_KEY }),
			]),
	});
}
