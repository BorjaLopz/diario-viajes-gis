export type DatePrecision = "DAY" | "MONTH" | "YEAR";

export interface Visit {
	id: number;
	placeId: number;
	visitDate: string;
	datePrecision: DatePrecision;
	rating: number | null;
	notes: string | null;
	// Miniatura de la portada (la marcada o, si no hay, la primera foto); null sin fotos
	coverThumbnailUrl: string | null;
	// Viaje al que pertenece; null si ninguno
	tripId: number | null;
	createdAt: string;
}

export interface VisitRequest {
	visitDate: string;
	datePrecision: DatePrecision;
	rating: number | null;
	notes: string | null;
}
