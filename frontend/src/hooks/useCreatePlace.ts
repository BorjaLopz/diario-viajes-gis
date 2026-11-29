import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { UseMutationResult } from "@tanstack/react-query";
import { createPlace } from "../api/places";
import type { Place, PlaceRequest } from "../types/place";
import { PLACES_QUERY_KEY } from "./usePlaces";

export function useCreatePlace(): UseMutationResult<Place, Error, PlaceRequest> {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: createPlace,
		onSuccess: () => queryClient.invalidateQueries({ queryKey: PLACES_QUERY_KEY }),
	});
}
