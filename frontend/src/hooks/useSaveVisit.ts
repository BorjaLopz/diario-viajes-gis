import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { UseMutationResult } from "@tanstack/react-query";
import { createVisit, updateVisit } from "../api/visits";
import type { Visit, VisitRequest } from "../types/visit";
import { PLACES_QUERY_KEY } from "./usePlaces";
import { TRIPS_QUERY_KEY } from "./useTrips";

// visitId null = alta; con id = edición
export function useSaveVisit(
	placeId: number,
	visitId: number | null,
): UseMutationResult<Visit, Error, VisitRequest> {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: (request: VisitRequest) =>
			visitId === null ? createVisit(placeId, request) : updateVisit(visitId, request),
		// ["places"] incluye las visitas de cada lugar y la lista de lugares (año de la portada en el mapa)
		// ["trips"] incluye las visitas de cada viaje (su ficha)
		onSuccess: () =>
			Promise.all([
				queryClient.invalidateQueries({ queryKey: PLACES_QUERY_KEY }),
				queryClient.invalidateQueries({ queryKey: TRIPS_QUERY_KEY }),
			]),
	});
}
