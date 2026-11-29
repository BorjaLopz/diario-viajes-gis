export type DatePrecision = "DAY" | "MONTH" | "YEAR";

export interface Visit {
	id: number;
	placeId: number;
	visitDate: string;
	datePrecision: DatePrecision;
	rating: number | null;
	notes: string | null;
	createdAt: string;
}

export interface VisitRequest {
	visitDate: string;
	datePrecision: DatePrecision;
	rating: number | null;
	notes: string | null;
}
