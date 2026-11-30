import type { Place, PlaceRequest } from "../types/place";
import { apiRequest } from "./client";

export function fetchPlaces(): Promise<Place[]> {
	return apiRequest<Place[]>("/api/places");
}

export function createPlace(request: PlaceRequest): Promise<Place> {
	return apiRequest<Place>("/api/places", {
		method: "POST",
		body: JSON.stringify(request),
	});
}

export function updatePlace(placeId: number, request: PlaceRequest): Promise<Place> {
	return apiRequest<Place>(`/api/places/${placeId}`, {
		method: "PUT",
		body: JSON.stringify(request),
	});
}

export function deletePlace(placeId: number): Promise<void> {
	return apiRequest<void>(`/api/places/${placeId}`, { method: "DELETE" });
}
