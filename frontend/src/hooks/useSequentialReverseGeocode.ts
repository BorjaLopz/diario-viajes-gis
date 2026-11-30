import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { reverseGeocode } from "../api/photon";
import type { Coordinates } from "../types/geo";
import type { SearchResult } from "../types/search";

// Pausa entre peticiones: Photon es gratuito y de uso justo, no hay que lanzarlas de golpe
const GAP_MS = 250;

export interface KeyedCoordinates extends Coordinates {
	key: string;
}

export interface SequentialGeocodeResult {
	// Resultado por clave; null = Photon no encontró nada o falló
	results: ReadonlyMap<string, SearchResult | null>;
	isDone: boolean;
}

function wait(ms: number): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, ms));
}

/*
 * Geocodificación inversa de muchos puntos, de uno en uno. Usa la misma caché que
 * useReverseGeocode, así que un punto ya consultado no repite petición.
 * points debe ser estable (mismo array entre renders) o se volvería a empezar.
 */
export function useSequentialReverseGeocode(points: KeyedCoordinates[]): SequentialGeocodeResult {
	const queryClient = useQueryClient();
	const [results, setResults] = useState<ReadonlyMap<string, SearchResult | null>>(() => new Map());

	useEffect(() => {
		// En StrictMode o si cambian los puntos, la vuelta anterior se cancela con esta bandera
		let cancelled = false;

		async function run(): Promise<void> {
			for (const point of points) {
				let result: SearchResult | null = null;
				try {
					result = await queryClient.fetchQuery({
						queryKey: ["reverseGeocode", point.latitude, point.longitude],
						queryFn: ({ signal }) => reverseGeocode(point.latitude, point.longitude, signal),
						staleTime: Infinity,
					});
				} catch {
					// Un fallo no detiene el resto: ese destino se queda sin nombre sugerido
				}
				if (cancelled) {
					return;
				}
				setResults((previous) => new Map(previous).set(point.key, result));
				await wait(GAP_MS);
			}
		}

		void run();
		return () => {
			cancelled = true;
		};
	}, [points, queryClient]);

	return { results, isDone: points.every((point) => results.has(point.key)) };
}
