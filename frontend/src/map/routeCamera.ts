import type View from "ol/View";
import type { Coordinate } from "ol/coordinate";
import { boundingExtent, getCenter } from "ol/extent";

// Zoom en cada parada (≈ la ciudad y sus alrededores)
const ROUTE_STOP_ZOOM = 12;
// Margen [arriba, derecha, abajo, izquierda] para los controles que flotan sobre el mapa: abajo,
// la tarjeta de la ruta y el dock; arriba, el buscador y los chips. Con hueco para el nombre del
// destino, que va debajo de su punto
export const ROUTE_PADDING_MOBILE = [170, 56, 220, 56];
export const ROUTE_PADDING_DESKTOP = [130, 140, 210, 140];

export interface Camera {
	center: Coordinate;
	zoom: number;
}

// Centro de la vista para que el punto quede en el centro del hueco libre de controles (que no
// es el de la pantalla). En el mapa la y crece hacia arriba; en la pantalla, hacia abajo
function centerFor(view: View, point: Coordinate, zoom: number, padding: number[]): Coordinate {
	const [top, right, bottom, left] = padding;
	const resolution = view.getResolutionForZoom(zoom);
	return [
		point[0] - ((left - right) / 2) * resolution,
		point[1] + ((top - bottom) / 2) * resolution,
	];
}

// De cerca, en una parada
export function closeupCamera(view: View, point: Coordinate, padding: number[]): Camera {
	return { center: centerFor(view, point, ROUTE_STOP_ZOOM, padding), zoom: ROUTE_STOP_ZOOM };
}

// Un tramo entero a la vista (nunca más cerca que en las paradas)
export function segmentCamera(
	view: View,
	size: number[],
	from: Coordinate,
	to: Coordinate,
	padding: number[],
): Camera {
	const extent = boundingExtent([from, to]);
	const [top, right, bottom, left] = padding;
	const inner = [Math.max(size[0] - left - right, 1), Math.max(size[1] - top - bottom, 1)];
	const fitZoom = view.getZoomForResolution(view.getResolutionForExtent(extent, inner));
	// Puntos iguales: la resolución sale 0 y el zoom, infinito
	const zoom =
		fitZoom !== undefined && Number.isFinite(fitZoom)
			? Math.min(fitZoom, ROUTE_STOP_ZOOM)
			: ROUTE_STOP_ZOOM;
	return { center: centerFor(view, getCenter(extent), zoom, padding), zoom };
}

export function currentCamera(view: View): Camera | null {
	const center = view.getCenter();
	const zoom = view.getZoom();
	return center && zoom !== undefined ? { center, zoom } : null;
}

/*
 * Paso intermedio entre dos cámaras (progress de 0 a 1). El zoom va lineal (cada nivel tarda
 * lo mismo) y el centro se mueve al ritmo de la escala, no del tiempo: al alejarse, primero sube
 * y luego se desplaza; al acercarse, se desplaza mientras aún está lejos. Así lo que hay en
 * pantalla nunca pasa a toda velocidad (es lo que hace un mapa al hacer zoom sobre un punto).
 */
export function mixCameras(from: Camera, to: Camera, progress: number): Camera {
	const zoom = from.zoom + (to.zoom - from.zoom) * progress;
	const scaleFrom = 2 ** -from.zoom;
	const scaleTo = 2 ** -to.zoom;
	const weight =
		Math.abs(scaleTo - scaleFrom) < 1e-12
			? progress
			: (2 ** -zoom - scaleFrom) / (scaleTo - scaleFrom);
	return {
		center: [
			from.center[0] + (to.center[0] - from.center[0]) * weight,
			from.center[1] + (to.center[1] - from.center[1]) * weight,
		],
		zoom,
	};
}

export function applyCamera(view: View, camera: Camera): void {
	if (view.getAnimating()) {
		view.cancelAnimations();
	}
	view.setCenter(camera.center);
	view.setZoom(camera.zoom);
}
