import { useEffect, useRef, useState, useImperativeHandle } from "react";
import type { JSX, Ref } from "react";
import OlMap from "ol/Map";
import View from "ol/View";
import Feature from "ol/Feature";
import Point from "ol/geom/Point";
import TileLayer from "ol/layer/Tile";
import VectorLayer from "ol/layer/Vector";
import OSM from "ol/source/OSM";
import VectorSource from "ol/source/Vector";
import { fromLonLat, toLonLat, transformExtent } from "ol/proj";
import "ol/ol.css";
import { DRAFT_PIN_STYLE, pinStyleFor } from "../map/pinStyles";
import type { Coordinates, MapTarget } from "../types/geo";
import type { Place } from "../types/place";

// [longitud, latitud]: centro de la península
const INITIAL_CENTER: [number, number] = [-3.7, 40.4];
const INITIAL_ZOOM = 5;
// Margen en píxeles alrededor del pin que cuenta como clic (útil en el móvil)
const HIT_TOLERANCE = 6;
// Encuadre inicial: margen en píxeles [arriba, derecha, abajo, izquierda]
const FIT_PADDING = [64, 64, 64, 64];
// Evita acercarse hasta el nivel de calle cuando solo hay un lugar
const FIT_MAX_ZOOM = 12;
const FIT_DURATION_MS = 600;
// Zoom máximo al ir a un resultado de búsqueda (un punto concreto, un edificio...)
const FOCUS_MAX_ZOOM = 16;

// Órdenes que MapView acepta desde fuera (vía ref)
export interface MapViewHandle {
	flyTo: (target: MapTarget) => void;
}

interface MapViewProps {
	places: Place[];
	selectedPlaceId: number | null;
	// Punto del formulario de alta (pin provisional); null si no se está creando nada
	draftLocation: Coordinates | null;
	onPinClick: (placeId: number) => void;
	onMapClick: (latitude: number, longitude: number) => void;
	ref?: Ref<MapViewHandle>;
}

function MapView({
	places,
	selectedPlaceId,
	draftLocation,
	onPinClick,
	onMapClick,
	ref,
}: MapViewProps): JSX.Element {
	const mapElementRef = useRef<HTMLDivElement>(null);
	const mapRef = useRef<OlMap | null>(null);
	const hasFittedRef = useRef(false);
	const [vectorSource] = useState(() => new VectorSource());
	const [draftSource] = useState(() => new VectorSource());

	useEffect(() => {
		const mapElement = mapElementRef.current;
		if (!mapElement) {
			return;
		}

		const pinLayer = new VectorLayer({ source: vectorSource });
		const map = new OlMap({
			target: mapElement,
			layers: [
				new TileLayer({ source: new OSM() }),
				pinLayer,
				new VectorLayer({ source: draftSource, style: DRAFT_PIN_STYLE }),
			],
			view: new View({
				center: fromLonLat(INITIAL_CENTER),
				zoom: INITIAL_ZOOM,
			}),
		});
		mapRef.current = map;

		// Solo los pines de lugares son "clicables"; el provisional no
		const hitOptions = {
			hitTolerance: HIT_TOLERANCE,
			layerFilter: (layer: unknown) => layer === pinLayer,
		};

		map.on("singleclick", (event) => {
			const feature = map.forEachFeatureAtPixel(event.pixel, (clicked) => clicked, hitOptions);
			const placeId = feature?.getId();
			if (typeof placeId === "number") {
				onPinClick(placeId);
				return;
			}
			// event.coordinate viene en EPSG:3857; toLonLat lo pasa a [longitud, latitud]
			const [longitude, latitude] = toLonLat(event.coordinate);
			onMapClick(latitude, longitude);
		});

		map.on("pointermove", (event) => {
			const isOverPin = map.hasFeatureAtPixel(event.pixel, hitOptions);
			mapElement.style.cursor = isOverPin ? "pointer" : "";
		});

		return () => {
			map.setTarget(undefined);
			mapRef.current = null;
			hasFittedRef.current = false;
		};
	}, [vectorSource, draftSource, onPinClick, onMapClick]);

	useEffect(() => {
		vectorSource.clear();
		vectorSource.addFeatures(
			places.map((place) => {
				const feature = new Feature({
					geometry: new Point(fromLonLat([place.longitude, place.latitude])),
					name: place.name,
				});
				feature.setId(place.id);
				feature.setStyle(pinStyleFor(place, place.id === selectedPlaceId));
				return feature;
			}),
		);
	}, [places, selectedPlaceId, vectorSource]);

	useEffect(() => {
		draftSource.clear();
		if (draftLocation) {
			draftSource.addFeature(
				new Feature(new Point(fromLonLat([draftLocation.longitude, draftLocation.latitude]))),
			);
		}
	}, [draftLocation, draftSource]);

	useEffect(() => {
		const map = mapRef.current;
		const extent = vectorSource.getExtent();
		if (!map || !extent || hasFittedRef.current || places.length === 0) {
			return;
		}
		map.getView().fit(extent, {
			padding: FIT_PADDING,
			maxZoom: FIT_MAX_ZOOM,
			duration: FIT_DURATION_MS,
		});
		hasFittedRef.current = true;
	}, [places, vectorSource]);

	useImperativeHandle(
		ref,
		() => ({
			flyTo(target: MapTarget): void {
				const view = mapRef.current?.getView();
				if (!view) {
					return;
				}
				if (target.extent) {
					view.fit(transformExtent(target.extent, "EPSG:4326", "EPSG:3857"), {
						padding: FIT_PADDING,
						maxZoom: FOCUS_MAX_ZOOM,
						duration: FIT_DURATION_MS,
					});
				} else {
					view.animate({
						center: fromLonLat([target.longitude, target.latitude]),
						zoom: FOCUS_MAX_ZOOM,
						duration: FIT_DURATION_MS,
					});
				}
			},
		}),
		[],
	);

	return <div ref={mapElementRef} className="map" />;
}

export default MapView;
