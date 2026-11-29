import type { Visit, VisitRequest } from "../types/visit";
import { apiRequest } from "./client";

export function fetchVisitsByPlace(placeId: number): Promise<Visit[]> {
	return apiRequest<Visit[]>(`/api/places/${placeId}/visits`);
}

export function createVisit(placeId: number, request: VisitRequest): Promise<Visit> {
	return apiRequest<Visit>(`/api/places/${placeId}/visits`, {
		method: "POST",
		body: JSON.stringify(request),
	});
}
