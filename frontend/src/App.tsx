import { useCallback, useState } from "react";
import type { JSX } from "react";
import MapView from "./components/MapView";
import PlaceForm from "./components/PlaceForm";
import PlacePanel from "./components/PlacePanel";
import { usePlaces } from "./hooks/usePlaces";
import type { Place } from "./types/place";

type PanelState =
	| { mode: "closed" }
	| { mode: "view"; placeId: number }
	| { mode: "create"; latitude: number; longitude: number };

const NO_PLACES: Place[] = [];
const CLOSED_PANEL: PanelState = { mode: "closed" };

function App(): JSX.Element {
	const { data: places = NO_PLACES, error } = usePlaces();
	const [panel, setPanel] = useState<PanelState>(CLOSED_PANEL);

	const openPlace = useCallback((placeId: number) => {
		setPanel({ mode: "view", placeId });
	}, []);

	const handleMapClick = useCallback((latitude: number, longitude: number) => {
		// Si hay un panel abierto, el clic en el mapa solo lo cierra
		setPanel((current) =>
			current.mode === "closed" ? { mode: "create", latitude, longitude } : CLOSED_PANEL,
		);
	}, []);

	const closePanel = (): void => setPanel(CLOSED_PANEL);

	const selectedPlace =
		panel.mode === "view" ? (places.find((place) => place.id === panel.placeId) ?? null) : null;

	return (
		<>
			{error && <div className="map-error">{error.message}</div>}
			<MapView places={places} onPinClick={openPlace} onMapClick={handleMapClick} />
			{selectedPlace && (
				<PlacePanel key={selectedPlace.id} place={selectedPlace} onClose={closePanel} />
			)}
			{panel.mode === "create" && (
				<PlaceForm
					latitude={panel.latitude}
					longitude={panel.longitude}
					onCancel={closePanel}
					onCreated={openPlace}
				/>
			)}
		</>
	);
}

export default App;
