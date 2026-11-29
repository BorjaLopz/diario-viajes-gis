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
	createdAt: string;
}
