import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { UseMutationResult } from "@tanstack/react-query";
import { createVisit, updateVisit } from "../api/visits";
import type { Visit, VisitRequest } from "../types/visit";
import { placeVisitsQueryKey } from "./usePlaceVisits";

// visitId null = alta; con id = edición
export function useSaveVisit(
	placeId: number,
	visitId: number | null,
): UseMutationResult<Visit, Error, VisitRequest> {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: (request: VisitRequest) =>
			visitId === null ? createVisit(placeId, request) : updateVisit(visitId, request),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: placeVisitsQueryKey(placeId) }),
	});
}
