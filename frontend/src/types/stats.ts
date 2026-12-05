import type { DatePrecision } from "./visit";
import type { MarkerShape } from "./trip";

export interface CountryCount {
	countryCode: string;
	placeCount: number;
}

export interface PlaceDistance {
	placeId: number;
	name: string;
	countryCode: string;
	distanceKm: number;
}

export interface TripSpan {
	tripId: number;
	name: string;
	startDate: string;
	endDate: string;
	color: string;
	markerShape: MarkerShape;
}

// period: número de mes (1-12) o año, según el campo
export interface PeriodCount {
	period: number;
	placeCount: number;
}

export interface RatedVisit {
	placeId: number;
	name: string;
	rating: number;
	visitDate: string;
}

// Una parada de la ruta, con la fecha de la visita con la que empieza
export interface RoutePoint {
	placeId: number;
	name: string;
	countryCode: string | null;
	latitude: number;
	longitude: number;
	visitDate: string;
	datePrecision: DatePrecision;
}

// Resumen de un año (o de todo el diario si year es null). Espejo de StatsResponse
export interface Stats {
	year: number | null;
	firstYear: number | null;
	placeCount: number;
	visitCount: number;
	tripCount: number;
	photoCount: number;
	newPlaceCount: number;
	countries: CountryCount[];
	newCountryCodes: string[];
	// null si no hay casa guardada
	distanceKm: number | null;
	farthestPlace: PlaceDistance | null;
	longestTrip: TripSpan | null;
	busiestMonth: PeriodCount | null;
	busiestYear: PeriodCount | null;
	topRated: RatedVisit | null;
	photoUrls: string[];
	// Paradas en orden cronológico (sin repetir la misma seguida), para dibujar la ruta
	route: RoutePoint[];
}
