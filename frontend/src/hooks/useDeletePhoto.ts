import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { UseMutationResult } from "@tanstack/react-query";
import { deletePhoto } from "../api/photos";
import { invalidatePhotoQueries } from "./invalidatePhotoQueries";

export function useDeletePhoto(visitId: number): UseMutationResult<void, Error, number> {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: deletePhoto,
		// Se espera al refetch: "Borrando…" dura hasta que la foto desaparece del visor
		onSuccess: () => invalidatePhotoQueries(queryClient, visitId),
	});
}
