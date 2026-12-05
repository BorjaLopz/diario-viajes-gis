import { useQuery } from "@tanstack/react-query";
import type { UseQueryResult } from "@tanstack/react-query";
import { fetchVisitsByTrip } from "../api/visits";
import type { Visit } from "../types/visit";
import { TRIPS_QUERY_KEY } from "./useTrips";

// Bajo ["trips"]: al guardar o borrar un viaje o una visita se invalida con el resto de viajes
export function useTripVisits(tripId: number): UseQueryResult<Visit[], Error> {
	return useQuery({
		queryKey: [...TRIPS_QUERY_KEY, tripId, "visits"],
		queryFn: () => fetchVisitsByTrip(tripId),
	});
}
