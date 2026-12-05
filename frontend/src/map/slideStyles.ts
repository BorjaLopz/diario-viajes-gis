import { Icon, Style } from "ol/style";
import type { Place } from "../types/place";
import type { PlaceCover } from "./placeCover";

/*
 * Diapositivas del mapa: la portada de cada lugar enmarcada como una diapositiva
 * (marco blanco, ventana redondeada y el año estampado abajo), flotando sobre su chincheta.
 * OpenLayers no sabe componer imágenes, así que cada diapositiva se dibuja una vez en un
 * <canvas> y se usa como icono.
 */

// Medidas en píxeles CSS
const FRAME_SIZE = 64;
const FRAME_BORDER = 6;
const STAMP_HEIGHT = 14;
const FRAME_RADIUS = 5;
const WINDOW_RADIUS = 3;
// Margen alrededor del marco para la sombra y la diapositiva "de atrás" de la pila
const MARGIN = 10;
const CANVAS_SIZE = FRAME_SIZE + MARGIN * 2;
// Inclinación de la diapositiva de atrás cuando el lugar tiene varias visitas
const STACK_ANGLE_RAD = (9 * Math.PI) / 180;

// Posición respecto a la punta de la aguja: la cabeza de la chincheta queda a la derecha y arriba
const PIN_HEAD_OFFSET_X = 8;
const LIFT = 44;
const SELECTED_LIFT = 58;

const INK = "#16161a";
const WHITE = "#ffffff";
const BACK_FRAME = "#f1efe9";
const BACK_FRAME_EDGE = "#9d9b94";
// Desplazamiento de la diapositiva de atrás, para que asome por arriba a la derecha
const STACK_OFFSET_X = 5;
const STACK_OFFSET_Y = -4;
const STAMP_FONT = '700 10px "Archivo Variable"';
const YELLOW = "#f2b705";
const SUNKEN = "#ecebe6";

// Imágenes ya cargadas (o que fallaron) por URL; una URL de portada nunca cambia de contenido
const images = new Map<string, HTMLImageElement | "error">();
const stylesCache = new Map<string, Style>();

function loadImage(url: string, onLoad: () => void): HTMLImageElement | null {
	const cached = images.get(url);
	if (cached === "error") {
		return null;
	}
	if (cached) {
		return cached.complete ? cached : null;
	}
	const image = new Image();
	image.decoding = "async";
	image.onload = onLoad;
	image.onerror = () => images.set(url, "error");
	image.src = url;
	images.set(url, image);
	return null;
}

function roundedRect(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	width: number,
	height: number,
	radius: number,
): void {
	ctx.beginPath();
	ctx.roundRect(x, y, width, height, radius);
}

// Dibuja la foto recortada para cubrir la ventana sin deformarse (como object-fit: cover)
function drawCover(
	ctx: CanvasRenderingContext2D,
	image: HTMLImageElement,
	x: number,
	y: number,
	width: number,
	height: number,
): void {
	const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
	const sourceWidth = width / scale;
	const sourceHeight = height / scale;
	const sourceX = (image.naturalWidth - sourceWidth) / 2;
	const sourceY = (image.naturalHeight - sourceHeight) / 2;
	ctx.drawImage(image, sourceX, sourceY, sourceWidth, sourceHeight, x, y, width, height);
}

function drawSlide(
	image: HTMLImageElement,
	year: number | null,
	stacked: boolean,
	isSelected: boolean,
): HTMLCanvasElement {
	// A la densidad de la pantalla para que el marco y el texto salgan nítidos
	const pixelRatio = window.devicePixelRatio || 1;
	const canvas = document.createElement("canvas");
	canvas.width = CANVAS_SIZE * pixelRatio;
	canvas.height = CANVAS_SIZE * pixelRatio;
	const ctx = canvas.getContext("2d");
	if (!ctx) {
		return canvas;
	}
	ctx.scale(pixelRatio, pixelRatio);

	ctx.shadowColor = "rgba(22, 22, 26, 0.3)";
	ctx.shadowBlur = 6;
	ctx.shadowOffsetY = 2;

	// Varias visitas: otra diapositiva asoma detrás, algo girada
	if (stacked) {
		ctx.save();
		ctx.translate(CANVAS_SIZE / 2 + STACK_OFFSET_X, CANVAS_SIZE / 2 + STACK_OFFSET_Y);
		ctx.rotate(STACK_ANGLE_RAD);
		roundedRect(ctx, -FRAME_SIZE / 2, -FRAME_SIZE / 2, FRAME_SIZE, FRAME_SIZE, FRAME_RADIUS);
		ctx.fillStyle = BACK_FRAME;
		ctx.fill();
		ctx.lineWidth = 1;
		ctx.strokeStyle = BACK_FRAME_EDGE;
		ctx.stroke();
		ctx.restore();
	}

	roundedRect(ctx, MARGIN, MARGIN, FRAME_SIZE, FRAME_SIZE, FRAME_RADIUS);
	ctx.fillStyle = isSelected ? YELLOW : WHITE;
	ctx.fill();
	ctx.shadowColor = "transparent";
	if (isSelected) {
		ctx.lineWidth = 1.5;
		ctx.strokeStyle = INK;
		ctx.stroke();
	}

	// Ventana con la foto
	const windowX = MARGIN + FRAME_BORDER;
	const windowY = MARGIN + FRAME_BORDER;
	const windowWidth = FRAME_SIZE - FRAME_BORDER * 2;
	const windowHeight = FRAME_SIZE - FRAME_BORDER - STAMP_HEIGHT;
	ctx.save();
	roundedRect(ctx, windowX, windowY, windowWidth, windowHeight, WINDOW_RADIUS);
	ctx.fillStyle = SUNKEN;
	ctx.fill();
	ctx.clip();
	drawCover(ctx, image, windowX, windowY, windowWidth, windowHeight);
	ctx.restore();

	// Año estampado en el marco, en la tipografía estrecha de la app
	if (year !== null) {
		ctx.fillStyle = INK;
		ctx.font = `${STAMP_FONT}, system-ui, sans-serif`;
		ctx.fontStretch = "condensed";
		ctx.letterSpacing = "0.6px";
		ctx.textAlign = "center";
		ctx.textBaseline = "middle";
		ctx.fillText(String(year), CANVAS_SIZE / 2, MARGIN + FRAME_SIZE - STAMP_HEIGHT / 2 + 0.5);
	}

	return canvas;
}

/*
 * Estilo de la diapositiva de un lugar, o null si no tiene portada o la foto aún no ha cargado.
 * onImageLoad se llama cuando termina de cargar, para que el mapa vuelva a pintar la capa.
 */
export function slideStyleFor(
	place: Place,
	cover: PlaceCover,
	isSelected: boolean,
	onImageLoad: () => void,
): Style | null {
	const url = cover.thumbnailUrl;
	const image = loadImage(url, onImageLoad);
	if (!image) {
		return null;
	}

	const stacked = place.visitCount > 1;
	const key = `${url}|${cover.year}|${stacked}|${isSelected}`;
	let style = stylesCache.get(key);
	if (!style) {
		const pixelRatio = window.devicePixelRatio || 1;
		const lift = isSelected ? SELECTED_LIFT : LIFT;
		style = new Style({
			image: new Icon({
				img: drawSlide(image, cover.year, stacked, isSelected),
				// El punto de la imagen que cae sobre la punta de la aguja: así el marco queda
				// centrado sobre la cabeza de la chincheta y justo por encima de ella
				anchor: [
					(CANVAS_SIZE / 2 - PIN_HEAD_OFFSET_X) * pixelRatio,
					(MARGIN + FRAME_SIZE + lift) * pixelRatio,
				],
				anchorXUnits: "pixels",
				anchorYUnits: "pixels",
				scale: 1 / pixelRatio,
			}),
		});
		// Si la fuente aún no ha cargado, el año sale con la de respaldo: no se guarda en caché
		// para que se vuelva a dibujar bien en cuanto esté disponible
		if (document.fonts.check(STAMP_FONT)) {
			stylesCache.set(key, style);
		}
	}
	return style;
}

// Cuando dos diapositivas se solapan, se oculta la de menor prioridad: primero la seleccionada,
// después los favoritos y, entre iguales, la visita más reciente
export function slidePriority(place: Place, cover: PlaceCover, isSelected: boolean): number {
	const level = isSelected ? 2 : place.favorite ? 1 : 0;
	return level * 10_000 + cover.year;
}
