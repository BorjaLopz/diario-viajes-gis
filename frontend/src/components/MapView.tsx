import { useEffect, useRef, useState } from "react";
import type { JSX } from "react";
import OlMap from "ol/Map";
import View from "ol/View";
import Feature from "ol/Feature";
import Point from "ol/geom/Point";
import TileLayer from "ol/layer/Tile";
import VectorLayer from "ol/layer/Vector";
import OSM from "ol/source/OSM";
import VectorSource from "ol/source/Vector";
import { Circle as CircleStyle, Fill, Stroke, Style } from "ol/style";
import { fromLonLat } from "ol/proj";
import "ol/ol.css";
import type { Place } from "../types/place";

// [longitud, latitud]: centro de la península
const INITIAL_CENTER: [number, number] = [-3.7, 40.4];
const INITIAL_ZOOM = 5;

const PIN_STYLE = new Style({
	image: new CircleStyle({
		radius: 7,
		fill: new Fill({ color: "#e4572e" }),
		stroke: new Stroke({ color: "#ffffff", width: 2 }),
	}),
});

interface MapViewProps {
	places: Place[];
}

function MapView({ places }: MapViewProps): JSX.Element {
	const mapElementRef = useRef<HTMLDivElement>(null);
	const [vectorSource] = useState(() => new VectorSource());

	useEffect(() => {
		if (!mapElementRef.current) {
			return;
		}

		const map = new OlMap({
			target: mapElementRef.current,
			layers: [
				new TileLayer({ source: new OSM() }),
				new VectorLayer({ source: vectorSource, style: PIN_STYLE }),
			],
			view: new View({
				center: fromLonLat(INITIAL_CENTER),
				zoom: INITIAL_ZOOM,
			}),
		});

		return () => map.setTarget(undefined);
	}, [vectorSource]);

	useEffect(() => {
		vectorSource.clear();
		vectorSource.addFeatures(
			places.map(
				(place) =>
					new Feature({
						geometry: new Point(fromLonLat([place.longitude, place.latitude])),
						name: place.name,
					}),
			),
		);
	}, [places, vectorSource]);

	return <div ref={mapElementRef} className="map" />;
}

export default MapView;
