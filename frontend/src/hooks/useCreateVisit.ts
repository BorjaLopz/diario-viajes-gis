import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { UseMutationResult } from "@tanstack/react-query";
import { createVisit } from "../api/visits";
import type { Visit, VisitRequest } from "../types/visit";
import { placeVisitsQueryKey } from "./usePlaceVisits";

export function useCreateVisit(placeId: number): UseMutationResult<Visit, Error, VisitRequest> {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: (request: VisitRequest) => createVisit(placeId, request),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: placeVisitsQueryKey(placeId) }),
	});
}
