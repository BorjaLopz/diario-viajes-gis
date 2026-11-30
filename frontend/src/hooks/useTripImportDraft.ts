import { useMemo, useState } from "react";
import type { PlaceCandidate, TimelineImport, TripCandidate } from "../timeline/googleTimeline";
import type { Coordinates } from "../types/geo";
import type { Place } from "../types/place";
import type { ImportedTripRequest, Trip, TripImportRequest } from "../types/trip";
import { distanceKm } from "../utils/distanceKm";
import { MARKER_COLORS, MARKER_SHAPES } from "../map/markers";
import { useSequentialReverseGeocode } from "./useSequentialReverseGeocode";

// Un destino a menos de esta distancia de un lugar que ya tienes se suma a ese lugar
const EXISTING_MATCH_KM = 3;
const COUNTRY_CODE = /^[A-Za-z]{2}$/;
const MAX_NAMES_IN_TRIP_NAME = 3;
const LIST_FORMAT = new Intl.ListFormat("es", { type: "conjunction" });

export type DestinationProblem = "missingName" | "missingCountry";

export interface DestinationRow {
	key: string;
	placeKey: string;
	included: boolean;
	visitDate: string;
	point: Coordinates;
	// Lugar existente al que se sumaría; null si no hay ninguno cerca
	match: Place | null;
	usesExisting: boolean;
	name: string;
	suggestedName: string | null;
	suggestedCity: string | null;
	countryCode: string;
	isGeocoding: boolean;
	problem: DestinationProblem | null;
}

export interface TripRow {
	key: string;
	startDate: string;
	endDate: string;
	distanceKm: number | null;
	included: boolean;
	alreadyImported: boolean;
	name: string;
	suggestedName: string;
	destinations: DestinationRow[];
	problem: string | null;
}

export interface TripImportDraft {
	trips: TripRow[];
	geocodedCount: number;
	placeCount: number;
	selectedTripCount: number;
	problemCount: number;
	toggle: (key: string) => void;
	renameTrip: (tripKey: string, name: string) => void;
	renamePlace: (placeKey: string, name: string) => void;
	setCountry: (placeKey: string, countryCode: string) => void;
	toggleCreateNew: (placeKey: string) => void;
	buildRequest: () => TripImportRequest;
}

// Estilo n-ésimo: primero todos los colores con la primera forma, luego con la segunda...
function nthMarkerStyle(index: number): Pick<ImportedTripRequest, "color" | "markerShape"> {
	return {
		color: MARKER_COLORS[index % MARKER_COLORS.length],
		markerShape: MARKER_SHAPES[Math.floor(index / MARKER_COLORS.length) % MARKER_SHAPES.length],
	};
}

function nearestPlace(point: Coordinates, places: Place[]): Place | null {
	let best: Place | null = null;
	let bestDistance = EXISTING_MATCH_KM;
	for (const place of places) {
		const distance = distanceKm(point, place);
		if (distance <= bestDistance) {
			best = place;
			bestDistance = distance;
		}
	}
	return best;
}

function suggestTripName(names: string[]): string {
	const unique = [...new Set(names.filter((name) => name !== ""))];
	if (unique.length <= MAX_NAMES_IN_TRIP_NAME) {
		return LIST_FORMAT.format(unique);
	}
	const rest = unique.length - (MAX_NAMES_IN_TRIP_NAME - 1);
	return LIST_FORMAT.format([...unique.slice(0, MAX_NAMES_IN_TRIP_NAME - 1), `${rest} más`]);
}

// Clave por fechas: un viaje con las mismas fechas que uno guardado ya se importó
const tripDatesKey = (trip: { startDate: string; endDate: string }): string =>
	`${trip.startDate}|${trip.endDate}`;

/*
 * Estado de la pantalla de revisión. Solo se guarda lo que el usuario cambia (casillas
 * conmutadas, nombres editados...); todo lo demás se deriva, igual que en el alta de lugares.
 */
export function useTripImportDraft(
	data: TimelineImport,
	places: Place[],
	existingTrips: Trip[],
): TripImportDraft {
	const geocoding = useSequentialReverseGeocode(data.places);
	// Claves (de viaje o destino) cuya casilla difiere de la opción por defecto
	const [toggled, setToggled] = useState<ReadonlySet<string>>(() => new Set());
	const [tripNames, setTripNames] = useState<Readonly<Record<string, string>>>({});
	const [placeNames, setPlaceNames] = useState<Readonly<Record<string, string>>>({});
	const [countries, setCountries] = useState<Readonly<Record<string, string>>>({});
	const [createNew, setCreateNew] = useState<ReadonlySet<string>>(() => new Set());

	const candidatesByKey = useMemo(
		() => new Map<string, PlaceCandidate>(data.places.map((place) => [place.key, place])),
		[data.places],
	);
	const matches = useMemo(
		() => new Map(data.places.map((place) => [place.key, nearestPlace(place, places)])),
		[data.places, places],
	);
	const importedDates = useMemo(() => new Set(existingTrips.map(tripDatesKey)), [existingTrips]);

	function toDestinationRow(trip: TripCandidate, index: number): DestinationRow {
		const destination = trip.destinations[index];
		const { placeKey } = destination;
		const candidate = candidatesByKey.get(placeKey);
		const point = candidate ?? { latitude: 0, longitude: 0 };
		const geo = geocoding.results.get(placeKey);
		const match = matches.get(placeKey) ?? null;
		const usesExisting = match !== null && !createNew.has(placeKey);
		const suggestedName = geo ? (geo.city ?? geo.name) : null;
		const name = usesExisting ? match.name : (placeNames[placeKey] ?? suggestedName ?? "");
		const countryCode = countries[placeKey] ?? geo?.countryCode?.toUpperCase() ?? "";
		const isGeocoding = !geocoding.results.has(placeKey);

		let problem: DestinationProblem | null = null;
		if (!usesExisting && !isGeocoding) {
			if (name.trim() === "") {
				problem = "missingName";
			} else if (!COUNTRY_CODE.test(countryCode)) {
				problem = "missingCountry";
			}
		}

		return {
			key: destination.key,
			placeKey,
			included: !toggled.has(destination.key),
			visitDate: destination.visitDate,
			point,
			match,
			usesExisting,
			name,
			suggestedName,
			suggestedCity: geo?.city ?? null,
			countryCode,
			isGeocoding,
			problem,
		};
	}

	const trips: TripRow[] = data.trips.map((trip) => {
		const alreadyImported = importedDates.has(tripDatesKey(trip));
		// Los viajes ya importados empiezan desmarcados para no duplicarlos
		const included = alreadyImported === toggled.has(trip.key);
		const destinations = trip.destinations.map((_, index) => toDestinationRow(trip, index));
		const includedDestinations = destinations.filter((row) => row.included);
		const suggestedName = suggestTripName(includedDestinations.map((row) => row.name));
		const name = tripNames[trip.key] ?? suggestedName;

		let problem: string | null = null;
		if (included && includedDestinations.length === 0) {
			problem = "Marca al menos un destino";
		} else if (included && name.trim() === "") {
			problem = "Ponle nombre al viaje";
		}

		return {
			key: trip.key,
			startDate: trip.startDate,
			endDate: trip.endDate,
			distanceKm: trip.distanceKm,
			included,
			alreadyImported,
			name,
			suggestedName,
			destinations,
			problem,
		};
	});

	const selectedTrips = trips.filter((trip) => trip.included);
	const problemCount = selectedTrips.reduce(
		(count, trip) =>
			count +
			(trip.problem ? 1 : 0) +
			trip.destinations.filter((row) => row.included && row.problem).length,
		0,
	);

	function toggle(key: string): void {
		setToggled((previous) => {
			const next = new Set(previous);
			if (!next.delete(key)) {
				next.add(key);
			}
			return next;
		});
	}

	function toggleCreateNew(placeKey: string): void {
		setCreateNew((previous) => {
			const next = new Set(previous);
			if (!next.delete(placeKey)) {
				next.add(placeKey);
			}
			return next;
		});
	}

	function buildRequest(): TripImportRequest {
		const newPlaces = new Map<string, TripImportRequest["newPlaces"][number]>();
		const requestTrips = selectedTrips.map((trip, index) => ({
			name: trip.name.trim(),
			startDate: trip.startDate,
			endDate: trip.endDate,
			...nthMarkerStyle(existingTrips.length + index),
			destinations: trip.destinations
				.filter((row) => row.included)
				.map((row) => {
					if (row.usesExisting && row.match) {
						return { existingPlaceId: row.match.id, newPlaceKey: null, visitDate: row.visitDate };
					}
					// Un mismo lugar nuevo (p. ej. dos viajes a Madrid) se declara una sola vez
					if (!newPlaces.has(row.placeKey)) {
						newPlaces.set(row.placeKey, {
							key: row.placeKey,
							place: {
								name: row.name.trim(),
								city: row.suggestedCity,
								countryCode: row.countryCode,
								latitude: row.point.latitude,
								longitude: row.point.longitude,
								favorite: false,
								wishlist: false,
								notes: null,
							},
						});
					}
					return { existingPlaceId: null, newPlaceKey: row.placeKey, visitDate: row.visitDate };
				}),
		}));
		return { newPlaces: [...newPlaces.values()], trips: requestTrips };
	}

	return {
		trips,
		geocodedCount: geocoding.results.size,
		placeCount: data.places.length,
		selectedTripCount: selectedTrips.length,
		problemCount,
		toggle,
		renameTrip: (tripKey, name) => setTripNames((previous) => ({ ...previous, [tripKey]: name })),
		renamePlace: (placeKey, name) =>
			setPlaceNames((previous) => ({ ...previous, [placeKey]: name })),
		setCountry: (placeKey, countryCode) =>
			setCountries((previous) => ({ ...previous, [placeKey]: countryCode })),
		toggleCreateNew,
		buildRequest,
	};
}
