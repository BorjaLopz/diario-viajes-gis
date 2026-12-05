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
import { boundingExtent } from "ol/extent";
import "ol/ol.css";
import type { FeatureLike } from "ol/Feature";
import { pinVisibility } from "../map/placeFilter";
import type { MapFilter } from "../map/placeFilter";
import { DRAFT_PIN_STYLE, pinStyleFor } from "../map/pinStyles";
import { slidePriority, slideStyleFor } from "../map/slideStyles";
import { accuracyCircle, userLocationFeatures } from "../map/userLocation";
import type { UserLocation } from "../hooks/useGeolocation";
import type { Coordinates, MapTarget } from "../types/geo";
import type { Place } from "../types/place";
import type { Trip } from "../types/trip";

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
// Al encuadrar un viaje o un año: margen extra donde flotan la leyenda (izquierda), los
// botones (arriba) y la línea de tiempo (abajo)
const TRIP_FIT_PADDING_DESKTOP = [96, 64, 120, 320];
const TRIP_FIT_PADDING_MOBILE = [180, 32, 120, 32];
const MOBILE_MAX_WIDTH = 640;
// Zoom máximo al ir a un resultado de búsqueda (un punto concreto, un edificio...)
const FOCUS_MAX_ZOOM = 16;
// Las diapositivas con la portada solo aparecen con el mapa más cerca que esto (≈ nivel provincia)
const SLIDES_MIN_ZOOM = 7;
// Al ubicarte: cerca, pero sin pasarse si el GPS es muy preciso (se vería solo una calle)
const LOCATION_MAX_ZOOM = 17;
// Abajo queda la tarjeta de "Estás aquí": el punto se encuadra por encima de ella
const LOCATION_FIT_PADDING_DESKTOP = [96, 64, 200, 64];
// En el móvil, en la mitad de arriba: así sigue a la vista cuando se abre el alta, cuya hoja
// inferior ocupa más de media pantalla
const LOCATION_MOBILE_BOTTOM_SHARE = 0.55;

// Orden de pintado de las diapositivas: con declutter, la que se pinta antes tiene prioridad
function bySlidePriority(a: FeatureLike, b: FeatureLike): number {
	return (b.get("priority") as number) - (a.get("priority") as number);
}

// Órdenes que MapView acepta desde fuera (vía ref)
export interface MapViewHandle {
	flyTo: (target: MapTarget) => void;
	// Encuadra varios puntos (p. ej. los lugares de un viaje)
	fitTo: (points: Coordinates[]) => void;
	// Encuadra tu posición con su círculo de precisión
	showUserLocation: (location: UserLocation) => void;
}

interface MapViewProps {
	places: Place[];
	// Para el estilo de cada chincheta (color y forma de su viaje)
	tripsById: ReadonlyMap<number, Trip>;
	// Viaje y año filtrados: los lugares que no encajan se apagan (o se ocultan, en la
	// reproducción de la línea de tiempo)
	filter: MapFilter;
	selectedPlaceId: number | null;
	// Punto del formulario de alta (pin provisional); null si no se está creando nada
	draftLocation: Coordinates | null;
	// Tu posición (punto azul); null si no se ha pedido o se ha descartado
	userLocation: UserLocation | null;
	onPinClick: (placeId: number) => void;
	onMapClick: (latitude: number, longitude: number) => void;
	ref?: Ref<MapViewHandle>;
}

function MapView({
	places,
	tripsById,
	filter,
	selectedPlaceId,
	draftLocation,
	userLocation,
	onPinClick,
	onMapClick,
	ref,
}: MapViewProps): JSX.Element {
	const mapElementRef = useRef<HTMLDivElement>(null);
	const mapRef = useRef<OlMap | null>(null);
	const hasFittedRef = useRef(false);
	const [vectorSource] = useState(() => new VectorSource());
	const [draftSource] = useState(() => new VectorSource());
	const [slideSource] = useState(() => new VectorSource());
	const [userLocationSource] = useState(() => new VectorSource());

	useEffect(() => {
		const mapElement = mapElementRef.current;
		if (!mapElement) {
			return;
		}

		const pinLayer = new VectorLayer({ source: vectorSource });
		// declutter oculta las diapositivas que se solaparían; las chinchetas (otra capa) nunca
		const slideLayer: VectorLayer<VectorSource> = new VectorLayer({
			source: slideSource,
			declutter: true,
			minZoom: SLIDES_MIN_ZOOM,
			renderOrder: bySlidePriority,
			style: (feature) =>
				slideStyleFor(
					feature.get("place") as Place,
					feature.get("selected") as boolean,
					// Al cargar una portada hay que volver a pintar la capa para que aparezca
					() => slideLayer.changed(),
				) ?? undefined,
		});
		const map = new OlMap({
			target: mapElement,
			layers: [
				// Clase propia para apagar el mapa base desde CSS sin tocar los pines
				new TileLayer({ source: new OSM(), className: "base-tiles" }),
				// Debajo de las chinchetas: una diapositiva nunca tapa la chincheta de otro lugar
				slideLayer,
				pinLayer,
				// Por encima de las chinchetas: si estás junto a un lugar, el punto azul sigue viéndose
				new VectorLayer({ source: userLocationSource }),
				new VectorLayer({ source: draftSource, style: DRAFT_PIN_STYLE }),
			],
			view: new View({
				center: fromLonLat(INITIAL_CENTER),
				zoom: INITIAL_ZOOM,
			}),
		});
		mapRef.current = map;

		// Los pines y las diapositivas de lugares son "clicables"; el provisional no
		const hitOptions = {
			hitTolerance: HIT_TOLERANCE,
			layerFilter: (layer: unknown) => layer === pinLayer || layer === slideLayer,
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
	}, [vectorSource, draftSource, slideSource, userLocationSource, onPinClick, onMapClick]);

	useEffect(() => {
		// El seleccionado siempre se ve, aunque el filtro lo deje fuera
		const shown = places
			.map((place) => {
				const selected = place.id === selectedPlaceId;
				const visibility = pinVisibility(place, filter);
				return { place, selected, dimmed: visibility === "dimmed" && !selected, visibility };
			})
			.filter(({ selected, visibility }) => selected || visibility !== "hidden");

		vectorSource.clear();
		vectorSource.addFeatures(
			shown.map(({ place, selected, dimmed }) => {
				const feature = new Feature({
					geometry: new Point(fromLonLat([place.longitude, place.latitude])),
					name: place.name,
				});
				feature.setId(place.id);
				feature.setStyle(
					pinStyleFor(place, { selected, dimmed, filterTripId: filter.tripId }, tripsById),
				);
				return feature;
			}),
		);
		// Una diapositiva por lugar con portada (salvo los apagados por el filtro: solo serían
		// ruido); el estilo (y la carga de la foto) va en la capa
		slideSource.clear();
		slideSource.addFeatures(
			shown
				.filter(({ place, dimmed }) => place.coverThumbnailUrl !== null && !dimmed)
				.map(({ place }) => {
					const isSelected = place.id === selectedPlaceId;
					const feature = new Feature({
						geometry: new Point(fromLonLat([place.longitude, place.latitude])),
						place,
						selected: isSelected,
						priority: slidePriority(place, isSelected),
					});
					feature.setId(place.id);
					return feature;
				}),
		);
	}, [places, tripsById, filter, selectedPlaceId, vectorSource, slideSource]);

	useEffect(() => {
		draftSource.clear();
		if (draftLocation) {
			draftSource.addFeature(
				new Feature(new Point(fromLonLat([draftLocation.longitude, draftLocation.latitude]))),
			);
		}
	}, [draftLocation, draftSource]);

	useEffect(() => {
		userLocationSource.clear();
		if (userLocation) {
			userLocationSource.addFeatures(userLocationFeatures(userLocation));
		}
	}, [userLocation, userLocationSource]);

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
			fitTo(points: Coordinates[]): void {
				const view = mapRef.current?.getView();
				if (!view || points.length === 0) {
					return;
				}
				const extent = boundingExtent(
					points.map((point) => fromLonLat([point.longitude, point.latitude])),
				);
				const isMobile = (mapRef.current?.getSize()?.[0] ?? 0) <= MOBILE_MAX_WIDTH;
				view.fit(extent, {
					padding: isMobile ? TRIP_FIT_PADDING_MOBILE : TRIP_FIT_PADDING_DESKTOP,
					maxZoom: FIT_MAX_ZOOM,
					duration: FIT_DURATION_MS,
				});
			},
			showUserLocation(location: UserLocation): void {
				const view = mapRef.current?.getView();
				if (!view) {
					return;
				}
				// Se encuadra el círculo entero: con una ubicación imprecisa (wifi) se ve toda la zona
				// en la que puedes estar, no solo el centro
				const [width = 0, height = 0] = mapRef.current?.getSize() ?? [];
				const padding =
					width <= MOBILE_MAX_WIDTH
						? [120, 32, Math.round(height * LOCATION_MOBILE_BOTTOM_SHARE), 32]
						: LOCATION_FIT_PADDING_DESKTOP;
				view.fit(accuracyCircle(location).getExtent(), {
					padding,
					maxZoom: LOCATION_MAX_ZOOM,
					duration: FIT_DURATION_MS,
				});
			},
		}),
		[],
	);

	return <div ref={mapElementRef} className="map" />;
}

export default MapView;
