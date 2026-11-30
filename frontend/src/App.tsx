import { useCallback, useMemo, useState, useRef } from "react";
import type { JSX } from "react";
import ImportPanel from "./components/ImportPanel";
import MapActions from "./components/MapActions";
import MapView from "./components/MapView";
import PlaceForm from "./components/PlaceForm";
import PlacePanel from "./components/PlacePanel";
import TripLegend from "./components/TripLegend";
import TripsPanel from "./components/TripsPanel";
import Wrapped from "./components/Wrapped";
import YearTimeline from "./components/YearTimeline";
import { useYearTimeline } from "./hooks/useYearTimeline";
import type { MapFilter } from "./map/placeFilter";
import { usePlaces } from "./hooks/usePlaces";
import { useTrips } from "./hooks/useTrips";
import type { Place } from "./types/place";
import type { Trip } from "./types/trip";
import SearchBox from "./components/SearchBox";
import type { MapViewHandle } from "./components/MapView";

type PanelState =
	| { mode: "closed" }
	| { mode: "view"; placeId: number }
	| { mode: "edit"; placeId: number }
	| { mode: "create"; latitude: number; longitude: number }
	| { mode: "import" }
	| { mode: "trips" };

const NO_PLACES: Place[] = [];
const NO_TRIPS: Trip[] = [];
const CLOSED_PANEL: PanelState = { mode: "closed" };

// Resumen abierto: year null = todo el diario
interface SummaryState {
	year: number | null;
}

function App(): JSX.Element {
	const { data: places = NO_PLACES, error } = usePlaces();
	const { data: trips = NO_TRIPS } = useTrips();
	const [panel, setPanel] = useState<PanelState>(CLOSED_PANEL);
	// Viaje por el que se filtra el mapa; null = todos los lugares
	const [filterTripId, setFilterTripId] = useState<number | null>(null);
	const mapViewRef = useRef<MapViewHandle>(null);
	const [summary, setSummary] = useState<SummaryState | null>(null);

	// Años con alguna visita, de menor a mayor (los de la línea de tiempo)
	const years = useMemo(
		() => [...new Set(places.flatMap((place) => place.visitYears))].sort((a, b) => a - b),
		[places],
	);
	const timeline = useYearTimeline(years);

	const tripsById = useMemo(() => new Map(trips.map((trip) => [trip.id, trip])), [trips]);
	const placeCountByTrip = useMemo(() => {
		const counts = new Map<number, number>();
		for (const place of places) {
			for (const tripId of place.tripIds) {
				counts.set(tripId, (counts.get(tripId) ?? 0) + 1);
			}
		}
		return counts;
	}, [places]);

	// Si el viaje filtrado se borra, el filtro deja de aplicarse solo
	const activeTripId = filterTripId !== null && tripsById.has(filterTripId) ? filterTripId : null;
	const mapFilter = useMemo<MapFilter>(
		() => ({ tripId: activeTripId, year: timeline.year, cumulative: timeline.playing }),
		[activeTripId, timeline.year, timeline.playing],
	);

	const openPlace = useCallback((placeId: number) => {
		setPanel({ mode: "view", placeId });
	}, []);

	const handleMapClick = useCallback((latitude: number, longitude: number) => {
		setPanel((current) => {
			// Con el alta abierta, un nuevo clic solo mueve las coordenadas
			if (current.mode === "closed" || current.mode === "create") {
				return { mode: "create", latitude, longitude };
			}
			// La importación no se cierra con un clic suelto: se perdería la revisión
			if (current.mode === "import") {
				return current;
			}
			// Con la ficha, la edición o los viajes abiertos, el clic en el mapa los cierra
			return CLOSED_PANEL;
		});
	}, []);

	const closePanel = (): void => setPanel(CLOSED_PANEL);

	// Filtra por el viaje y encuadra sus lugares (null = volver a ver todos)
	function selectTrip(tripId: number | null): void {
		setFilterTripId(tripId);
		if (tripId !== null) {
			mapViewRef.current?.fitTo(places.filter((place) => place.tripIds.includes(tripId)));
		}
	}

	// Filtra por el año y encuadra sus lugares (null = volver a ver todos)
	function selectYear(year: number | null): void {
		timeline.select(year);
		if (year !== null) {
			mapViewRef.current?.fitTo(places.filter((place) => place.visitYears.includes(year)));
		}
	}

	// Al reproducir, se encuadra todo lo visitado para que los años vayan apareciendo
	function playTimeline(): void {
		mapViewRef.current?.fitTo(places.filter((place) => place.visitYears.length > 0));
		timeline.play();
	}

	const selectedPlaceId = panel.mode === "view" || panel.mode === "edit" ? panel.placeId : null;
	const selectedPlace = places.find((place) => place.id === selectedPlaceId) ?? null;

	return (
		<>
			{error && <div className="map-error">{error.message}</div>}
			<SearchBox onSelect={(result) => mapViewRef.current?.flyTo(result)} />
			{trips.length > 0 && (
				<TripLegend
					trips={trips}
					placeCountByTrip={placeCountByTrip}
					activeTripId={activeTripId}
					onSelect={selectTrip}
					onEdit={() => setPanel({ mode: "trips" })}
				/>
			)}
			<MapActions hidden={panel.mode !== "closed"} onImport={() => setPanel({ mode: "import" })} />
			{years.length > 0 && (
				<YearTimeline
					years={years}
					timeline={{ ...timeline, select: selectYear, play: playTimeline }}
					hidden={panel.mode !== "closed"}
					onShowSummary={(year) => setSummary({ year })}
				/>
			)}
			<MapView
				places={places}
				tripsById={tripsById}
				filter={mapFilter}
				selectedPlaceId={selectedPlaceId}
				draftLocation={panel.mode === "create" ? panel : null}
				onPinClick={openPlace}
				onMapClick={handleMapClick}
				ref={mapViewRef}
			/>

			{panel.mode === "view" && selectedPlace && (
				<PlacePanel
					key={selectedPlace.id}
					place={selectedPlace}
					onClose={closePanel}
					onEdit={() => setPanel({ mode: "edit", placeId: selectedPlace.id })}
					onDeleted={closePanel}
				/>
			)}

			{panel.mode === "edit" && selectedPlace && (
				<PlaceForm
					key={selectedPlace.id}
					place={selectedPlace}
					latitude={selectedPlace.latitude}
					longitude={selectedPlace.longitude}
					onCancel={() => openPlace(selectedPlace.id)}
					onSaved={openPlace}
				/>
			)}

			{panel.mode === "create" && (
				<PlaceForm
					place={null}
					latitude={panel.latitude}
					longitude={panel.longitude}
					onCancel={closePanel}
					onSaved={openPlace}
				/>
			)}

			{panel.mode === "import" && (
				<ImportPanel
					onClose={closePanel}
					onShowOnMap={(point) => mapViewRef.current?.flyTo({ ...point, extent: null })}
				/>
			)}

			{panel.mode === "trips" && (
				<TripsPanel
					trips={trips}
					placeCountByTrip={placeCountByTrip}
					onClose={closePanel}
					onShowTrip={(tripId) => {
						closePanel();
						selectTrip(tripId);
					}}
				/>
			)}

			{summary && <Wrapped year={summary.year} onClose={() => setSummary(null)} />}
		</>
	);
}

export default App;
