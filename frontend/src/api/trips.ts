import type { Trip, TripImportRequest, TripImportResponse, TripRequest } from "../types/trip";
import { apiRequest } from "./client";

export function fetchTrips(): Promise<Trip[]> {
	return apiRequest<Trip[]>("/api/trips");
}

export function createTrip(request: TripRequest): Promise<Trip> {
	return apiRequest<Trip>("/api/trips", {
		method: "POST",
		body: JSON.stringify(request),
	});
}

export function updateTrip(id: number, request: TripRequest): Promise<Trip> {
	return apiRequest<Trip>(`/api/trips/${id}`, {
		method: "PUT",
		body: JSON.stringify(request),
	});
}

export function deleteTrip(id: number): Promise<void> {
	return apiRequest<void>(`/api/trips/${id}`, { method: "DELETE" });
}

export function importTrips(request: TripImportRequest): Promise<TripImportResponse> {
	return apiRequest<TripImportResponse>("/api/imports/trips", {
		method: "POST",
		body: JSON.stringify(request),
	});
}
