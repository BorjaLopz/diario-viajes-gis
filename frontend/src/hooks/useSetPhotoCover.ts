import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { UseMutationResult } from "@tanstack/react-query";
import { setPhotoCover } from "../api/photos";
import type { Photo } from "../types/photo";
import { invalidatePhotoQueries } from "./invalidatePhotoQueries";

export function useSetPhotoCover(visitId: number): UseMutationResult<Photo, Error, number> {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: setPhotoCover,
		onSuccess: () => invalidatePhotoQueries(queryClient, visitId),
	});
}
