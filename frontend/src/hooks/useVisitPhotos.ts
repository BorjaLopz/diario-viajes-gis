import { useQuery } from "@tanstack/react-query";
import type { UseQueryResult } from "@tanstack/react-query";
import { fetchVisitPhotos } from "../api/photos";
import type { Photo } from "../types/photo";

export function visitPhotosQueryKey(visitId: number): readonly ["visits", number, "photos"] {
	return ["visits", visitId, "photos"] as const;
}

export function useVisitPhotos(visitId: number): UseQueryResult<Photo[], Error> {
	return useQuery({
		queryKey: visitPhotosQueryKey(visitId),
		queryFn: () => fetchVisitPhotos(visitId),
	});
}
