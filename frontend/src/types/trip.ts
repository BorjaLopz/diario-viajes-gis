import type { PlaceRequest } from "./place";

// Forma de la cabeza de la chincheta (la estrella queda para los favoritos)
export type MarkerShape = "CIRCLE" | "SQUARE" | "DIAMOND" | "TRIANGLE" | "HEXAGON";

export interface Trip {
	id: number;
	name: string;
	startDate: string;
	endDate: string;
	notes: string | null;
	color: string;
	markerShape: MarkerShape;
	createdAt: string;
}

// Alta y edición de un viaje
export interface TripRequest {
	name: string;
	startDate: string;
	endDate: string;
	notes: string | null;
	color: string;
	markerShape: MarkerShape;
}

// Importación de viajes: espejo de TripImportRequest del backend
export interface NewPlaceRequest {
	key: string;
	place: PlaceRequest;
}

export interface ImportedDestinationRequest {
	existingPlaceId: number | null;
	newPlaceKey: string | null;
	visitDate: string;
}

export interface ImportedTripRequest {
	name: string;
	startDate: string;
	endDate: string;
	color: string;
	markerShape: MarkerShape;
	destinations: ImportedDestinationRequest[];
}

export interface TripImportRequest {
	newPlaces: NewPlaceRequest[];
	trips: ImportedTripRequest[];
}

export interface TripImportResponse {
	tripsCreated: number;
	placesCreated: number;
	visitsCreated: number;
}
