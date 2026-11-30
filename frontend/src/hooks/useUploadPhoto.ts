import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { UseMutationResult } from "@tanstack/react-query";
import { uploadPhoto } from "../api/photos";
import type { Photo } from "../types/photo";
import { invalidatePhotoQueries } from "./invalidatePhotoQueries";

// El mismo límite que spring.servlet.multipart.max-file-size (25 MB)
const MAX_PHOTO_SIZE_BYTES = 25 * 1024 * 1024;

export function useUploadPhotos(visitId: number): UseMutationResult<Photo[], Error, File[]> {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: async (files: File[]) => {
			// Comprobarlo antes evita subir 25 MB para que el servidor los rechace
			const tooBig = files.find((file) => file.size > MAX_PHOTO_SIZE_BYTES);
			if (tooBig) {
				throw new Error(`"${tooBig.name}" pesa más de 25 MB`);
			}
			// Una a una: cada foto cuesta al servidor (EXIF, miniatura) y así no lo saturamos
			const uploaded: Photo[] = [];
			for (const file of files) {
				uploaded.push(await uploadPhoto(visitId, file));
			}
			return uploaded;
		},
		// onSettled y no onSuccess: si falla la tercera, las dos primeras ya están subidas y deben verse
		onSettled: () => invalidatePhotoQueries(queryClient, visitId),
	});
}
