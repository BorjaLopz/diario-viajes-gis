export interface Place {
	id: number;
	name: string;
	city: string | null;
	countryCode: string;
	latitude: number;
	longitude: number;
	favorite: boolean;
	wishlist: boolean;
	notes: string | null;
	// Para el mapa: número de visitas y portada de la visita más reciente con fotos
	visitCount: number;
	coverThumbnailUrl: string | null;
	coverYear: number | null;
	// Fecha de la primera visita; si es futura, el lugar solo tiene visitas previstas
	firstVisitDate: string | null;
	// Viajes en los que se visitó, del más reciente al más antiguo; el primero da el estilo del pin
	tripIds: number[];
	// Años con alguna visita, de menor a mayor (vacía si ninguna)
	visitYears: number[];
	// Portada de cada año con fotos, de menor a mayor (vacía si ninguna)
	yearCovers: YearCover[];
	createdAt: string;
}

export interface YearCover {
	year: number;
	thumbnailUrl: string;
}

export interface PlaceRequest {
	name: string;
	city: string | null;
	countryCode: string;
	latitude: number;
	longitude: number;
	favorite: boolean;
	wishlist: boolean;
	notes: string | null;
}
