import { useEffect, useRef, useState, useImperativeHandle } from "react";
import type { JSX, Ref } from "react";
import OlMap from "ol/Map";
import View from "ol/View";
import Feature from "ol/Feature";
import Point from "ol/geom/Point";
import LineString from "ol/geom/LineString";
import MultiPoint from "ol/geom/MultiPoint";
import type { Coordinate } from "ol/coordinate";
import TileLayer from "ol/layer/Tile";
import OSM from "ol/source/OSM";
import VectorLayer from "ol/layer/Vector";
import VectorSource from "ol/source/Vector";
import Cluster from "ol/source/Cluster";
import { fromLonLat, toLonLat, transformExtent } from "ol/proj";
import { boundingExtent } from "ol/extent";
import "ol/ol.css";
import type { FeatureLike } from "ol/Feature";
import type { Style } from "ol/style";
import { pinVisibility } from "../map/placeFilter";
import type { MapFilter } from "../map/placeFilter";
import { DRAFT_PIN_STYLE, pinStyleFor } from "../map/pinStyles";
import { clusterStyleFor } from "../map/clusterStyles";
import type { MapStyle } from "../hooks/useMapStyle";
import { slidePriority, slideStyleFor } from "../map/slideStyles";
import { coverFor } from "../map/placeCover";
import type { PlaceCover } from "../map/placeCover";
import { accuracyCircle, userLocationFeatures } from "../map/userLocation";
import {
	ROUTE_HEAD_STYLE,
	ROUTE_LINE_STYLE,
	ROUTE_STOP_STYLE,
	routeDestinationStyle,
	routePreviewStyle,
} from "../map/routeStyles";
import {
	ROUTE_PADDING_DESKTOP,
	ROUTE_PADDING_MOBILE,
	applyCamera,
	closeupCamera,
	currentCamera,
	mixCameras,
	segmentCamera,
} from "../map/routeCamera";
import type { Camera } from "../map/routeCamera";
import type { RouteFrame } from "../map/routeTimeline";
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
// Chinchetas a menos de esta distancia (px) se agrupan en un disco con el número de lugares
const CLUSTER_DISTANCE_PX = 44;
// Desde este zoom (≈ barrio) ya no se agrupa: se ve cada chincheta aunque se solapen
const CLUSTER_MAX_ZOOM = 15;
// Al tocar un grupo se encuadran sus lugares, como mucho hasta aquí (ya sin agrupar)
const CLUSTER_FIT_MAX_ZOOM = 16;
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
	// Ruta animada: se carga y encuadra con showRoute y se avanza con setRouteFrame (la fase de
	// la coreografía en curso, ver map/routeTimeline.ts)
	showRoute: (stops: RouteStop[]) => void;
	setRouteFrame: (frame: RouteFrame) => void;
	clearRoute: () => void;
}

export interface RouteStop extends Coordinates {
	name: string;
}

// Tras la última parada se vuelve a ver la ruta entera
const ROUTE_OVERVIEW_DURATION_MS = 1200;
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
// Parte final del recorrido de un tramo en la que la cámara baja hacia el destino
const LANDING_START = 0.6;

function easeInOutCubic(value: number): number {
	return value < 0.5 ? 4 * value ** 3 : 1 - (-2 * value + 2) ** 3 / 2;
}

// Arranca y frena suave: el punto sale despacio de una parada y llega despacio a la siguiente
function smoothstep(value: number): number {
	return value * value * (3 - 2 * value);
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
	// Mapa base claro u oscuro (el mismo OSM; el oscuro es un filtro CSS, ver index.css)
	mapStyle: MapStyle;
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
	mapStyle,
	onPinClick,
	onMapClick,
	ref,
}: MapViewProps): JSX.Element {
	const mapElementRef = useRef<HTMLDivElement>(null);
	const mapRef = useRef<OlMap | null>(null);
	const hasFittedRef = useRef(false);
	// Todas las chinchetas visibles salvo la seleccionada, que va aparte para no agruparse nunca
	const [vectorSource] = useState(() => new VectorSource());
	const [selectedSource] = useState(() => new VectorSource());
	const [draftSource] = useState(() => new VectorSource());
	const [slideSource] = useState(() => new VectorSource());
	const [userLocationSource] = useState(() => new VectorSource());
	// Línea y paradas de la ruta (bajo las chinchetas) y el punto que avanza (encima)
	const [routeSource] = useState(() => new VectorSource());
	const [routeHeadSource] = useState(() => new VectorSource());
	const routeStopsRef = useRef<Coordinate[]>([]);
	const routeNamesRef = useRef<string[]>([]);
	// Momento del fotograma anterior (para el paso de la cámara) y si ya se encuadró el final
	const routeIntroFromRef = useRef<Camera | null>(null);
	const routeOverviewRef = useRef(false);

	useEffect(() => {
		const mapElement = mapElementRef.current;
		if (!mapElement) {
			return;
		}

		// Lejos, grupos (Cluster junta las chinchetas cercanas en una sola); cerca, cada chincheta.
		// Las dos capas leen la misma fuente y se reparten el zoom
		const clusterSource = new Cluster({ source: vectorSource, distance: CLUSTER_DISTANCE_PX });
		const clusterLayer = new VectorLayer({
			source: clusterSource,
			maxZoom: CLUSTER_MAX_ZOOM,
			style: (cluster) => {
				const members = cluster.get("features") as Feature[];
				if (members.length === 1) {
					return members[0].getStyle() as Style;
				}
				// El grupo solo se apaga si todos sus lugares están fuera del filtro
				const allDimmed = members.every((member) => member.get("dimmed") === true);
				return clusterStyleFor(members.length, allDimmed);
			},
		});
		const pinLayer = new VectorLayer({ source: vectorSource, minZoom: CLUSTER_MAX_ZOOM });
		const selectedLayer = new VectorLayer({ source: selectedSource });
		// Lugares metidos en un grupo: sus diapositivas no se pintan (saldrían sueltas encima)
		let groupedIds = new Set<number>();
		clusterSource.on("change", () => {
			groupedIds = new Set(
				clusterSource
					.getFeatures()
					.map((cluster) => cluster.get("features") as Feature[])
					.filter((members) => members.length > 1)
					.flatMap((members) => members.map((member) => member.getId() as number)),
			);
			slideLayer.changed();
		});
		// declutter oculta las diapositivas que se solaparían; las chinchetas (otra capa) nunca
		const slideLayer: VectorLayer<VectorSource> = new VectorLayer({
			source: slideSource,
			declutter: true,
			minZoom: SLIDES_MIN_ZOOM,
			renderOrder: bySlidePriority,
			style: (feature, resolution) => {
				const isClustering =
					resolution > (mapRef.current?.getView().getResolutionForZoom(CLUSTER_MAX_ZOOM) ?? 0);
				if (isClustering && groupedIds.has(feature.getId() as number)) {
					return undefined;
				}
				return (
					slideStyleFor(
						feature.get("place") as Place,
						feature.get("cover") as PlaceCover,
						feature.get("selected") as boolean,
						// Al cargar una portada hay que volver a pintar la capa para que aparezca
						() => slideLayer.changed(),
					) ?? undefined
				);
			},
		});
		const map = new OlMap({
			target: mapElement,
			layers: [
				// Clase propia para apagar el mapa base desde CSS sin tocar los pines
				// preload: mientras llegan las teselas de un zoom, se ven las de menos detalle (borrosas)
				// en vez de huecos grises; importa al acercarse en la ruta
				new TileLayer({ source: new OSM(), className: "base-tiles", preload: Infinity }),
				// Debajo de las chinchetas: una diapositiva nunca tapa la chincheta de otro lugar
				slideLayer,
				new VectorLayer({ source: routeSource }),
				clusterLayer,
				pinLayer,
				selectedLayer,
				// Por encima de las chinchetas: si estás junto a un lugar, el punto azul sigue viéndose
				new VectorLayer({ source: userLocationSource }),
				new VectorLayer({ source: routeHeadSource, style: ROUTE_HEAD_STYLE }),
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
			layerFilter: (layer: unknown) =>
				layer === clusterLayer ||
				layer === pinLayer ||
				layer === selectedLayer ||
				layer === slideLayer,
		};

		map.on("singleclick", (event) => {
			const clicked = map.forEachFeatureAtPixel(event.pixel, (hit) => hit, hitOptions);
			const members = clicked?.get("features") as Feature[] | undefined;
			// Un grupo: se acerca el mapa a sus lugares hasta que se separan
			if (members && members.length > 1) {
				const extent = boundingExtent(
					members.map((member) => (member.getGeometry() as Point).getCoordinates()),
				);
				map.getView().fit(extent, {
					padding: FIT_PADDING,
					maxZoom: CLUSTER_FIT_MAX_ZOOM,
					duration: FIT_DURATION_MS,
				});
				return;
			}
			// Un grupo de uno es la propia chincheta
			const feature = members ? members[0] : clicked;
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
	}, [
		vectorSource,
		selectedSource,
		routeSource,
		routeHeadSource,
		draftSource,
		slideSource,
		userLocationSource,
		onPinClick,
		onMapClick,
	]);

	useEffect(() => {
		// El seleccionado siempre se ve, aunque el filtro lo deje fuera
		const shown = places
			.map((place) => {
				const selected = place.id === selectedPlaceId;
				const visibility = pinVisibility(place, filter);
				return { place, selected, dimmed: visibility === "dimmed" && !selected, visibility };
			})
			.filter(({ selected, visibility }) => selected || visibility !== "hidden");

		const pins = shown.map(({ place, selected, dimmed }) => {
			const feature = new Feature({
				geometry: new Point(fromLonLat([place.longitude, place.latitude])),
				name: place.name,
				dimmed,
			});
			feature.setId(place.id);
			feature.setStyle(
				pinStyleFor(place, { selected, dimmed, filterTripId: filter.tripId }, tripsById),
			);
			return feature;
		});
		vectorSource.clear();
		vectorSource.addFeatures(pins.filter((pin) => pin.getId() !== selectedPlaceId));
		selectedSource.clear();
		selectedSource.addFeatures(pins.filter((pin) => pin.getId() === selectedPlaceId));
		// Una diapositiva por lugar con portada (salvo los apagados por el filtro: solo serían
		// ruido), con la foto del año filtrado; el estilo (y la carga de la foto) va en la capa
		slideSource.clear();
		slideSource.addFeatures(
			shown
				.filter(({ dimmed }) => !dimmed)
				.map(({ place }) => ({ place, cover: coverFor(place, filter) }))
				.filter((slide): slide is { place: Place; cover: PlaceCover } => slide.cover !== null)
				.map(({ place, cover }) => {
					const isSelected = place.id === selectedPlaceId;
					const feature = new Feature({
						geometry: new Point(fromLonLat([place.longitude, place.latitude])),
						place,
						cover,
						selected: isSelected,
						priority: slidePriority(place, cover, isSelected),
					});
					feature.setId(place.id);
					return feature;
				}),
		);
	}, [places, tripsById, filter, selectedPlaceId, vectorSource, selectedSource, slideSource]);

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
			showRoute(stops: RouteStop[]): void {
				const coordinates = stops.map((stop) => fromLonLat([stop.longitude, stop.latitude]));
				routeStopsRef.current = coordinates;
				routeNamesRef.current = stops.map((stop) => stop.name);
				routeIntroFromRef.current = null;
				routeOverviewRef.current = false;
				routeSource.clear();
				routeHeadSource.clear();
				const view = mapRef.current?.getView();
				if (!view || coordinates.length === 0) {
					return;
				}
				const isMobile = (mapRef.current?.getSize()?.[0] ?? 0) <= MOBILE_MAX_WIDTH;
				view.fit(boundingExtent(coordinates), {
					padding: isMobile ? TRIP_FIT_PADDING_MOBILE : TRIP_FIT_PADDING_DESKTOP,
					maxZoom: FIT_MAX_ZOOM,
					duration: FIT_DURATION_MS,
				});
			},
			setRouteFrame({ segment, phase, t }: RouteFrame): void {
				const stops = routeStopsRef.current;
				if (stops.length === 0) {
					return;
				}
				const last = stops.length - 1;
				const index = Math.min(segment, last);
				const from = stops[index];
				const to = stops[Math.min(index + 1, last)];
				const reducedMotion = window.matchMedia(REDUCED_MOTION).matches;
				// Con movimiento reducido no hay recorridos: el punto y la cámara saltan
				const ease = (value: number): number => (reducedMotion ? 1 : easeInOutCubic(value));
				const showsSegment = (phase === "frame" || phase === "travel") && index < last;
				const along = phase !== "travel" ? 0 : reducedMotion ? Math.floor(t) : smoothstep(t);
				const head = [from[0] + (to[0] - from[0]) * along, from[1] + (to[1] - from[1]) * along];

				// Geometrías nuevas en cada fotograma: son pocas paradas (400 como mucho) y así
				// no hay que llevar la cuenta de qué ha cambiado
				const features = [];
				if (showsSegment) {
					// Lo que falta del tramo, punteado; aparece mientras la cámara se aleja
					const remaining = new Feature(new LineString([head, to]));
					remaining.setStyle(routePreviewStyle(phase === "frame" ? ease(t) : 1));
					features.push(remaining);
				}
				const line = new Feature(new LineString([...stops.slice(0, index + 1), head]));
				line.setStyle(ROUTE_LINE_STYLE);
				const reached = new Feature(new MultiPoint(stops.slice(0, index + 1)));
				reached.setStyle(ROUTE_STOP_STYLE);
				features.push(line, reached);
				routeSource.clear(true);
				routeSource.addFeatures(features);
				routeHeadSource.clear(true);
				routeHeadSource.addFeature(new Feature(new Point(head)));
				if (showsSegment) {
					const destination = new Feature(new Point(to));
					// Late cada ~1,4 s (con movimiento reducido, quieto)
					const radius = reducedMotion ? 16 : 16 + 3 * Math.sin(performance.now() / 220);
					destination.setStyle(routeDestinationStyle(routeNamesRef.current[index + 1], radius));
					routeHeadSource.addFeature(destination);
				}

				const map = mapRef.current;
				const view = map?.getView();
				const size = map?.getSize();
				if (!view || !size) {
					return;
				}
				const isMobile = size[0] <= MOBILE_MAX_WIDTH;
				const padding = isMobile ? ROUTE_PADDING_MOBILE : ROUTE_PADDING_DESKTOP;
				if (phase !== "end") {
					routeOverviewRef.current = false;
				}
				switch (phase) {
					case "overview":
						// La ruta entera, como la dejó showRoute (o el final, al repetir)
						routeIntroFromRef.current = null;
						return;
					case "intro": {
						// De la vista general a la primera parada, desde donde esté el mapa
						routeIntroFromRef.current ??= currentCamera(view);
						const start = routeIntroFromRef.current ?? closeupCamera(view, from, padding);
						applyCamera(view, mixCameras(start, closeupCamera(view, from, padding), ease(t)));
						return;
					}
					case "hold":
						applyCamera(view, closeupCamera(view, from, padding));
						return;
					case "frame":
						applyCamera(
							view,
							mixCameras(
								closeupCamera(view, from, padding),
								segmentCamera(view, size, from, to, padding),
								ease(t),
							),
						);
						return;
					case "travel": {
						// El punto avanza con el tramo entero a la vista; al acercarse al destino, la
						// cámara baja hacia él y aterriza a la vez que el punto
						const overview = segmentCamera(view, size, from, to, padding);
						const landing =
							reducedMotion || t < LANDING_START
								? 0
								: easeInOutCubic((t - LANDING_START) / (1 - LANDING_START));
						applyCamera(view, mixCameras(overview, closeupCamera(view, to, padding), landing));
						return;
					}
					case "end":
						// En la última parada y, al terminar, la ruta entera
						if (t < 1) {
							applyCamera(view, closeupCamera(view, from, padding));
						} else if (!routeOverviewRef.current) {
							routeOverviewRef.current = true;
							view.fit(boundingExtent(stops), {
								padding: isMobile ? TRIP_FIT_PADDING_MOBILE : TRIP_FIT_PADDING_DESKTOP,
								maxZoom: FIT_MAX_ZOOM,
								duration: reducedMotion ? 0 : ROUTE_OVERVIEW_DURATION_MS,
							});
						}
						return;
				}
			},
			clearRoute(): void {
				routeStopsRef.current = [];
				routeNamesRef.current = [];
				routeSource.clear();
				routeHeadSource.clear();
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
		[routeSource, routeHeadSource],
	);

	return <div ref={mapElementRef} className="map" data-map-style={mapStyle} />;
}

export default MapView;
