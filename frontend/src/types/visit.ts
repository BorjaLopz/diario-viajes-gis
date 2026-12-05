export type DatePrecision = "DAY" | "MONTH" | "YEAR";

export interface Visit {
	id: number;
	placeId: number;
	visitDate: string;
	// Último día de una estancia de varios días; null si fue un solo día
	endDate: string | null;
	datePrecision: DatePrecision;
	rating: number | null;
	notes: string | null;
	// Miniatura de la portada (la marcada o, si no hay, la primera foto); null sin fotos
	coverThumbnailUrl: string | null;
	// La misma portada en grande (2048 px), para la foto principal de la ficha; null sin fotos
	coverPreviewUrl: string | null;
	// Viaje al que pertenece; null si ninguno
	tripId: number | null;
	createdAt: string;
}

export interface VisitRequest {
	visitDate: string;
	endDate: string | null;
	datePrecision: DatePrecision;
	rating: number | null;
	notes: string | null;
	tripId: number | null;
}
