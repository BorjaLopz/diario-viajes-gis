import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { UseMutationResult } from "@tanstack/react-query";
import { deletePlace } from "../api/places";
import { PLACES_QUERY_KEY } from "./usePlaces";

export function useDeletePlace(): UseMutationResult<void, Error, number> {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: deletePlace,
		// Sin return a propósito: si esperásemos al refetch, el lugar desaparecería de la lista,
		// PlacePanel se desmontaría y el onSuccess del mutate (que cierra el panel) no llegaría a ejecutarse
		onSuccess: () => {
			void queryClient.invalidateQueries({ queryKey: PLACES_QUERY_KEY });
		},
	});
}
