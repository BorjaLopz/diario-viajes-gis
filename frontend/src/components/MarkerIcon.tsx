import type { JSX } from "react";
import { MARKER_HEIGHT, MARKER_WIDTH, markerDataUri } from "../map/markers";
import type { MarkerShape } from "../types/trip";

interface MarkerIconProps {
	color: string;
	shape: MarkerShape;
	// Alto en píxeles; el ancho se calcula para no deformarla
	size?: number;
}

// La misma chincheta del mapa, para la leyenda y los formularios. Decorativa (alt vacío)
function MarkerIcon({ color, shape, size = 28 }: MarkerIconProps): JSX.Element {
	return (
		<img
			src={markerDataUri({ color, shape })}
			width={Math.round((size * MARKER_WIDTH) / MARKER_HEIGHT)}
			height={size}
			alt=""
			draggable={false}
		/>
	);
}

export default MarkerIcon;
