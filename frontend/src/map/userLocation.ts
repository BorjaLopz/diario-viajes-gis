import Feature from "ol/Feature";
import Circle from "ol/geom/Circle";
import Point from "ol/geom/Point";
import { fromLonLat } from "ol/proj";
import { Circle as CircleStyle, Fill, Stroke, Style } from "ol/style";
import type { UserLocation } from "../hooks/useGeolocation";

/*
 * El punto azul de "estás aquí" y su círculo de precisión. Azul y no amarillo a propósito: es la
 * convención de todos los mapas y no se confunde con una chincheta ni con la selección.
 */

const BLUE = "#1a73e8";

const ACCURACY_STYLE = new Style({
	fill: new Fill({ color: "rgb(26 115 232 / 12%)" }),
	stroke: new Stroke({ color: "rgb(26 115 232 / 45%)", width: 1 }),
});

const DOT_STYLE = new Style({
	image: new CircleStyle({
		radius: 7,
		fill: new Fill({ color: BLUE }),
		stroke: new Stroke({ color: "#ffffff", width: 2.5 }),
	}),
});

// En EPSG:3857 las distancias se estiran con la latitud (1 / cos): sin corregirlo, el círculo
// de precisión saldría más pequeño de lo real lejos del ecuador
export function accuracyCircle(location: UserLocation): Circle {
	const center = fromLonLat([location.longitude, location.latitude]);
	const stretch = 1 / Math.cos((location.latitude * Math.PI) / 180);
	return new Circle(center, location.accuracy * stretch);
}

export function userLocationFeatures(location: UserLocation): Feature[] {
	const accuracy = new Feature(accuracyCircle(location));
	accuracy.setStyle(ACCURACY_STYLE);
	const dot = new Feature(new Point(fromLonLat([location.longitude, location.latitude])));
	dot.setStyle(DOT_STYLE);
	return [accuracy, dot];
}
