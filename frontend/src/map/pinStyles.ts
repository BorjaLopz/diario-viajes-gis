import { Icon, Style } from "ol/style";
import type { Place } from "../types/place";
import type { Trip } from "../types/trip";
import { DEFAULT_MARKER, NEEDLE_TIP, markerDataUri } from "./markers";
import type { MarkerOptions } from "./markers";
import { isPlannedPlace } from "../utils/plannedVisit";

/*
 * Estilos de OpenLayers para las chinchetas. El color y la forma salen del viaje más
 * reciente del lugar (o la amarilla de siempre si no tiene viaje); favorito y wishlist
 * se marcan encima: estrellita y cabeza hueca. Un lugar con solo visitas previstas
 * lleva la cabeza hueca con borde discontinuo.
 */

const SELECTED_SCALE = 1.35;
// Lugares fuera del filtro (viaje o año): siguen en el mapa como contexto, pero apagados y detrás
const DIMMED_OPACITY = 0.3;
const DIMMED_SCALE = 0.8;

function createPinStyle(options: MarkerOptions, opacity = 1, dimmed = false): Style {
	return new Style({
		image: new Icon({
			src: markerDataUri(options),
			anchor: NEEDLE_TIP,
			anchorXUnits: "pixels",
			anchorYUnits: "pixels",
			scale: options.selected ? SELECTED_SCALE : dimmed ? DIMMED_SCALE : 1,
			opacity: dimmed ? DIMMED_OPACITY : opacity,
		}),
		// El seleccionado siempre por encima del resto; los apagados, debajo
		zIndex: options.selected ? 1 : dimmed ? -1 : 0,
	});
}

// Hay pocas combinaciones distintas: se crean una vez y se reutilizan en cada render
const styleCache = new Map<string, Style>();

export interface PinState {
	selected: boolean;
	dimmed: boolean;
	// Viaje filtrado; null = sin filtro
	filterTripId: number | null;
}

export function pinStyleFor(
	place: Place,
	{ selected, dimmed: isOutOfFilter, filterTripId }: PinState,
	tripsById: ReadonlyMap<number, Trip>,
): Style {
	// El seleccionado nunca se apaga: es el que se está mirando
	const dimmed = isOutOfFilter && !selected;
	// Con filtro de viaje, los suyos llevan su chincheta (aunque tengan otro viaje más
	// reciente); si no, tripIds viene ordenada y la primera es la del viaje más reciente
	const tripId =
		filterTripId !== null && place.tripIds.includes(filterTripId) ? filterTripId : place.tripIds[0];
	const trip = tripId !== undefined ? tripsById.get(tripId) : undefined;
	const options: MarkerOptions = {
		color: trip?.color ?? DEFAULT_MARKER.color,
		shape: trip?.markerShape ?? DEFAULT_MARKER.shape,
		hollow: place.wishlist,
		planned: isPlannedPlace(place),
		favorite: place.favorite,
		selected,
	};
	const key = JSON.stringify({ ...options, dimmed });
	let style = styleCache.get(key);
	if (!style) {
		style = createPinStyle(options, 1, dimmed);
		styleCache.set(key, style);
	}
	return style;
}

// Pin provisional del alta: chincheta amarilla semitransparente
export const DRAFT_PIN_STYLE = createPinStyle(DEFAULT_MARKER, 0.6);
