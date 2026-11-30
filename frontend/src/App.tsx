import { useCallback, useState, useRef } from "react";
import type { JSX } from "react";
import MapView from "./components/MapView";
import PlaceForm from "./components/PlaceForm";
import PlacePanel from "./components/PlacePanel";
import { usePlaces } from "./hooks/usePlaces";
import type { Place } from "./types/place";
import SearchBox from "./components/SearchBox";
import type { MapViewHandle } from "./components/MapView";

type PanelState =
	| { mode: "closed" }
	| { mode: "view"; placeId: number }
	| { mode: "edit"; placeId: number }
	| { mode: "create"; latitude: number; longitude: number };

const NO_PLACES: Place[] = [];
const CLOSED_PANEL: PanelState = { mode: "closed" };

function App(): JSX.Element {
	const { data: places = NO_PLACES, error } = usePlaces();
	const [panel, setPanel] = useState<PanelState>(CLOSED_PANEL);
	const mapViewRef = useRef<MapViewHandle>(null);

	const openPlace = useCallback((placeId: number) => {
		setPanel({ mode: "view", placeId });
	}, []);

	const handleMapClick = useCallback((latitude: number, longitude: number) => {
		setPanel((current) => {
			// Con el alta abierta, un nuevo clic solo mueve las coordenadas
			if (current.mode === "closed" || current.mode === "create") {
				return { mode: "create", latitude, longitude };
			}
			// Con la ficha o la edición abiertas, el clic en el mapa las cierra
			return CLOSED_PANEL;
		});
	}, []);

	const closePanel = (): void => setPanel(CLOSED_PANEL);

	const selectedPlaceId = panel.mode === "view" || panel.mode === "edit" ? panel.placeId : null;
	const selectedPlace = places.find((place) => place.id === selectedPlaceId) ?? null;

	return (
		<>
			{error && <div className="map-error">{error.message}</div>}
			<SearchBox onSelect={(result) => mapViewRef.current?.flyTo(result)} />
			<MapView
				places={places}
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
		</>
	);
}

export default App;
