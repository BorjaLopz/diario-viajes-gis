import type { Coordinates } from "../types/geo";
import { distanceKm } from "../utils/distanceKm";

/*
 * Lectura del archivo de Cronología que exporta Google Maps desde el móvil.
 *
 * Google detecta los viajes (timelineMemory.trip), pero sus destinos no traen coordenadas.
 * Así que, para cada viaje, se toman las estancias de esos días y se agrupan por cercanía:
 * cada grupo es un destino. Todo ocurre en el navegador; el archivo nunca se sube.
 */

// Estancias más cortas se descartan (paradas para repostar, cafés...)
const MIN_STAY_MINUTES = 30;
// Estancias a menos de esta distancia se consideran el mismo destino del viaje
const DESTINATION_RADIUS_KM = 15;
// Los destinos tan cerca de casa son la salida o la llegada, no el viaje
const HOME_RADIUS_KM = 30;
// Destinos de viajes distintos a menos de esta distancia son el mismo lugar (Madrid dos veces)
const SAME_PLACE_RADIUS_KM = 3;
const HOME_TYPES = new Set(["HOME", "INFERRED_HOME"]);
const SKIPPED_TYPES = new Set(["HOME", "INFERRED_HOME", "WORK", "INFERRED_WORK"]);

// Forma del archivo de Google; solo tipamos lo que usamos
interface RawSegment {
	startTime: string;
	endTime: string;
	visit?: {
		topCandidate?: {
			placeId?: string;
			semanticType?: string;
			placeLocation?: { latLng?: string };
		};
	};
	timelineMemory?: {
		trip?: { distanceFromOriginKms?: number };
	};
}

interface Stay extends Coordinates {
	placeId: string | null;
	semanticType: string;
	start: number;
	end: number;
	// Fecha local del inicio (el archivo guarda la hora con su desfase, así que es la del sitio)
	localDate: string;
}

// Lugar que crearía la importación, compartido por los destinos cercanos entre sí
export interface PlaceCandidate extends Coordinates {
	key: string;
}

export interface DestinationCandidate {
	key: string;
	placeKey: string;
	visitDate: string;
	minutes: number;
}

export interface TripCandidate {
	key: string;
	startDate: string;
	endDate: string;
	distanceKm: number | null;
	destinations: DestinationCandidate[];
}

export interface TimelineImport {
	trips: TripCandidate[];
	places: PlaceCandidate[];
	// Casa detectada (se propone guardarla para calcular kilómetros); null si no se sabe
	home: Coordinates | null;
}

export class TimelineFormatError extends Error {}

// "40.4167°, -3.7033°" -> { latitude, longitude }
function parseLatLng(value: string | undefined): Coordinates | null {
	const match = value?.match(/^(-?\d+(?:\.\d+)?)°,\s*(-?\d+(?:\.\d+)?)°$/);
	return match ? { latitude: Number(match[1]), longitude: Number(match[2]) } : null;
}

function toStay(segment: RawSegment): Stay | null {
	const candidate = segment.visit?.topCandidate;
	const coordinates = parseLatLng(candidate?.placeLocation?.latLng);
	if (!candidate || !coordinates) {
		return null;
	}
	return {
		...coordinates,
		placeId: candidate.placeId ?? null,
		semanticType: candidate.semanticType ?? "UNKNOWN",
		start: Date.parse(segment.startTime),
		end: Date.parse(segment.endTime),
		localDate: segment.startTime.slice(0, 10),
	};
}

// Casa: lo que Google marca como tal o, si no marca nada, el sitio con más estancias
function findHomes(stays: Stay[]): Coordinates[] {
	const marked = stays.filter((stay) => HOME_TYPES.has(stay.semanticType));
	if (marked.length > 0) {
		return marked;
	}
	const counts = new Map<string, Stay[]>();
	for (const stay of stays) {
		if (stay.placeId) {
			counts.set(stay.placeId, [...(counts.get(stay.placeId) ?? []), stay]);
		}
	}
	const mostVisited = [...counts.values()].sort((a, b) => b.length - a.length)[0];
	return mostVisited ? [mostVisited[0]] : [];
}

// Si hay varias estancias en casa (o varias casas a lo largo de los años), la zona con más
const HOME_CLUSTER_KM = 1;
function mainHome(homes: Coordinates[]): Coordinates | null {
	const [largest] = cluster(homes, HOME_CLUSTER_KM).sort((a, b) => b.length - a.length);
	return largest ? { latitude: largest[0].latitude, longitude: largest[0].longitude } : null;
}

// Agrupación sencilla: cada punto entra en el primer grupo que tenga alguno a menos del radio
function cluster<T extends Coordinates>(points: T[], radiusKm: number): T[][] {
	const groups: T[][] = [];
	for (const point of points) {
		const group = groups.find((members) =>
			members.some((member) => distanceKm(member, point) <= radiusKm),
		);
		if (group) {
			group.push(point);
		} else {
			groups.push([point]);
		}
	}
	return groups;
}

const minutesOf = (stay: Stay): number => (stay.end - stay.start) / 60_000;

export function parseGoogleTimeline(json: unknown): TimelineImport {
	const segments = (json as { semanticSegments?: unknown })?.semanticSegments;
	if (!Array.isArray(segments)) {
		throw new TimelineFormatError(
			"No parece un archivo de Cronología de Google Maps (falta semanticSegments).",
		);
	}
	const rawSegments = segments as RawSegment[];
	const stays = rawSegments.map(toStay).filter((stay): stay is Stay => stay !== null);
	const homes = findHomes(stays);
	const isNearHome = (point: Coordinates): boolean =>
		homes.some((home) => distanceKm(home, point) <= HOME_RADIUS_KM);

	// Primero los destinos de cada viaje, con el punto de su estancia más larga
	const rawTrips = rawSegments
		.filter((segment) => segment.timelineMemory?.trip)
		.sort((a, b) => Date.parse(a.startTime) - Date.parse(b.startTime))
		.map((segment) => {
			const start = Date.parse(segment.startTime);
			const end = Date.parse(segment.endTime);
			const tripStays = stays.filter(
				(stay) =>
					stay.start >= start &&
					stay.start <= end &&
					minutesOf(stay) >= MIN_STAY_MINUTES &&
					!SKIPPED_TYPES.has(stay.semanticType) &&
					!isNearHome(stay),
			);
			const destinations = cluster(tripStays, DESTINATION_RADIUS_KM).map((group) => {
				const longest = group.reduce((a, b) => (minutesOf(b) > minutesOf(a) ? b : a));
				const visitDate = group.map((stay) => stay.localDate).sort()[0];
				const minutes = group.reduce((total, stay) => total + minutesOf(stay), 0);
				return {
					point: { latitude: longest.latitude, longitude: longest.longitude },
					visitDate,
					minutes,
				};
			});
			destinations.sort((a, b) => a.visitDate.localeCompare(b.visitDate));
			return {
				key: segment.startTime,
				startDate: segment.startTime.slice(0, 10),
				endDate: segment.endTime.slice(0, 10),
				distanceKm: segment.timelineMemory?.trip?.distanceFromOriginKms ?? null,
				destinations,
			};
		})
		.filter((trip) => trip.destinations.length > 0);

	// Después, los destinos cercanos de todos los viajes se unen en un único lugar
	const allDestinations = rawTrips.flatMap((trip) =>
		trip.destinations.map((destination) => ({ ...destination.point, destination })),
	);
	const places: PlaceCandidate[] = [];
	const placeKeyOf = new Map<object, string>();
	cluster(allDestinations, SAME_PLACE_RADIUS_KM).forEach((group, index) => {
		const key = `place-${index}`;
		places.push({ key, latitude: group[0].latitude, longitude: group[0].longitude });
		group.forEach((member) => placeKeyOf.set(member.destination, key));
	});

	const trips: TripCandidate[] = rawTrips.map((trip) => ({
		key: trip.key,
		startDate: trip.startDate,
		endDate: trip.endDate,
		distanceKm: trip.distanceKm,
		destinations: trip.destinations.map((destination, index) => ({
			key: `${trip.key}#${index}`,
			placeKey: placeKeyOf.get(destination) ?? "",
			visitDate: destination.visitDate,
			minutes: Math.round(destination.minutes),
		})),
	}));

	return { trips, places, home: mainHome(homes) };
}
