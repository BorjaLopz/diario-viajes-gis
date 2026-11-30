import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { UseMutationResult } from "@tanstack/react-query";
import { deleteVisit } from "../api/visits";
import { placeVisitsQueryKey } from "./usePlaceVisits";

export function useDeleteVisit(placeId: number): UseMutationResult<void, Error, number> {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: deleteVisit,
		// Aquí sí esperamos al refetch: "Borrando..." dura hasta que la visita sale de la lista
		onSuccess: () => queryClient.invalidateQueries({ queryKey: placeVisitsQueryKey(placeId) }),
	});
}
