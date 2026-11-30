import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { UseMutationResult } from "@tanstack/react-query";
import { deleteTrip } from "../api/trips";
import { PLACES_QUERY_KEY } from "./usePlaces";
import { TRIPS_QUERY_KEY } from "./useTrips";

export function useDeleteTrip(): UseMutationResult<void, Error, number> {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: deleteTrip,
		// Las visitas se quedan sin viaje: cambian los viajes de cada lugar (y su chincheta)
		onSuccess: () =>
			Promise.all([
				queryClient.invalidateQueries({ queryKey: TRIPS_QUERY_KEY }),
				queryClient.invalidateQueries({ queryKey: PLACES_QUERY_KEY }),
			]),
	});
}
