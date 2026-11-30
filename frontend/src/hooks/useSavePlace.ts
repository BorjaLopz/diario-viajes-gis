import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { UseMutationResult } from "@tanstack/react-query";
import { createPlace, updatePlace } from "../api/places";
import type { Place, PlaceRequest } from "../types/place";
import { PLACES_QUERY_KEY } from "./usePlaces";

// placeId null = alta; con id = edición
export function useSavePlace(
	placeId: number | null,
): UseMutationResult<Place, Error, PlaceRequest> {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: (request: PlaceRequest) =>
			placeId === null ? createPlace(request) : updatePlace(placeId, request),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: PLACES_QUERY_KEY }),
	});
}
