import { useEffect, useState } from "react";
import { fetchPlaces } from "../api/places";
import type { Place } from "../types/place";

interface UsePlacesResult {
	places: Place[];
	loading: boolean;
	error: string | null;
}

export function usePlaces(): UsePlacesResult {
	const [places, setPlaces] = useState<Place[]>([]);
	const [loading, setLoading] = useState<boolean>(false);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		let ignore = false;

		fetchPlaces()
			.then((data) => {
				if (!ignore) {
					setPlaces(data);
				}
			})
			.catch((err: unknown) => {
				if (!ignore) {
					setError(err instanceof Error ? err.message : "Error desconocido");
				}
			})
			.finally(() => {
				if (!ignore) {
					setLoading(false);
				}
			});

		return () => {
			ignore = true;
		};
	}, []);

	return { places, loading, error };
}
