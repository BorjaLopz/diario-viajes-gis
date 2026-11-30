import type { QueryClient } from "@tanstack/react-query";
import { PLACES_QUERY_KEY } from "./usePlaces";
import { visitPhotosQueryKey } from "./useVisitPhotos";

// Cualquier cambio en las fotos de una visita puede cambiar su portada, que también se muestra
// en la lista de visitas y en el mapa (ambas bajo ["places"])
export function invalidatePhotoQueries(
	queryClient: QueryClient,
	visitId: number,
): Promise<unknown> {
	return Promise.all([
		queryClient.invalidateQueries({ queryKey: visitPhotosQueryKey(visitId) }),
		queryClient.invalidateQueries({ queryKey: PLACES_QUERY_KEY }),
	]);
}
