import type { JSX } from "react";
import MapView from "./components/MapView";
import { usePlaces } from "./hooks/usePlaces";

function App(): JSX.Element {
	const { places, error } = usePlaces();

	return (
		<>
			{error && <div className="map-error">{error}</div>}
			<MapView places={places} />
		</>
	);
}

export default App;
