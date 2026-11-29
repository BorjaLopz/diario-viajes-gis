import type { JSX } from "react";
import MapView from "./components/MapView";
import { usePlaces } from "./hooks/usePlaces";
import type { Place } from "./types/place";

const NO_PLACES: Place[] = [];

function App(): JSX.Element {
	const { data: places = NO_PLACES, error } = usePlaces();

	return (
		<>
			{error && <div className="map-error">{error.message}</div>}
			<MapView places={places} />
		</>
	);
}

export default App;
