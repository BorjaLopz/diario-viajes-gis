import type { Visit, VisitRequest } from "../types/visit";
import { apiRequest } from "./client";

export function fetchVisitsByPlace(placeId: number): Promise<Visit[]> {
	return apiRequest<Visit[]>(`/api/places/${placeId}/visits`);
}

// Visitas de un viaje, en orden cronológico
export function fetchVisitsByTrip(tripId: number): Promise<Visit[]> {
	return apiRequest<Visit[]>(`/api/trips/${tripId}/visits`);
}

export function createVisit(placeId: number, request: VisitRequest): Promise<Visit> {
	return apiRequest<Visit>(`/api/places/${placeId}/visits`, {
		method: "POST",
		body: JSON.stringify(request),
	});
}

export function updateVisit(visitId: number, request: VisitRequest): Promise<Visit> {
	return apiRequest<Visit>(`/api/visits/${visitId}`, {
		method: "PUT",
		body: JSON.stringify(request),
	});
}

export function deleteVisit(visitId: number): Promise<void> {
	return apiRequest<void>(`/api/visits/${visitId}`, { method: "DELETE" });
}
