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
