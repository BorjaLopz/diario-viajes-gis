import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { UseMutationResult } from "@tanstack/react-query";
import { deleteVisit } from "../api/visits";
import { PLACES_QUERY_KEY } from "./usePlaces";
import { TRIPS_QUERY_KEY } from "./useTrips";

export function useDeleteVisit(): UseMutationResult<void, Error, number> {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: deleteVisit,
		// Aquí sí esperamos al refetch: "Borrando..." dura hasta que la visita sale de la lista.
		// ["places"] incluye las visitas del lugar y la lista de lugares (nº de visitas y portada)
		// ["trips"] incluye las visitas de cada viaje (su ficha)
		onSuccess: () =>
			Promise.all([
				queryClient.invalidateQueries({ queryKey: PLACES_QUERY_KEY }),
				queryClient.invalidateQueries({ queryKey: TRIPS_QUERY_KEY }),
			]),
	});
}
