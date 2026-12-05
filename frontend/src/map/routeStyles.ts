import { Circle as CircleStyle, Fill, Stroke, Style, Text } from "ol/style";

// Colores fijos (no del tema): la ruta se pinta sobre el mapa, claro u oscuro
const YELLOW = "#f2b705";
const CASING = "rgb(17 18 20 / 60%)";
const DARK = "#111214";

// Línea recorrida: amarilla con un borde oscuro para que se lea sobre cualquier mapa
export const ROUTE_LINE_STYLE = [
	new Style({
		stroke: new Stroke({ color: CASING, width: 7, lineCap: "round", lineJoin: "round" }),
	}),
	new Style({
		stroke: new Stroke({ color: YELLOW, width: 3.5, lineCap: "round", lineJoin: "round" }),
	}),
];

// Paradas ya alcanzadas
export const ROUTE_STOP_STYLE = new Style({
	image: new CircleStyle({
		radius: 4,
		fill: new Fill({ color: YELLOW }),
		stroke: new Stroke({ color: DARK, width: 1.5 }),
	}),
});

// El punto que avanza: con un halo para encontrarlo de un vistazo. zIndex: por encima del
// anillo del destino, que va en la misma capa
export const ROUTE_HEAD_STYLE = [
	new Style({
		zIndex: 2,
		image: new CircleStyle({ radius: 14, fill: new Fill({ color: "rgb(242 183 5 / 28%)" }) }),
	}),
	new Style({
		zIndex: 2,
		image: new CircleStyle({
			radius: 7,
			fill: new Fill({ color: YELLOW }),
			stroke: new Stroke({ color: DARK, width: 2.5 }),
		}),
	}),
];

// El destino del tramo: un anillo que late (radius cambia en cada fotograma) y su nombre debajo
export function routeDestinationStyle(name: string, radius: number): Style[] {
	return [
		new Style({
			zIndex: 1,
			image: new CircleStyle({
				radius,
				fill: new Fill({ color: "rgb(242 183 5 / 14%)" }),
				stroke: new Stroke({ color: YELLOW, width: 2.5 }),
			}),
			text: new Text({
				text: name,
				offsetY: 30,
				font: '700 13px "Archivo Variable", system-ui, sans-serif',
				fill: new Fill({ color: "#f0eee8" }),
				stroke: new Stroke({ color: "rgb(17 18 20 / 85%)", width: 4 }),
			}),
		}),
	];
}

// Lo que queda del tramo en curso: punteado, para ver adónde se va antes de recorrerlo
export function routePreviewStyle(opacity: number): Style {
	return new Style({
		stroke: new Stroke({
			color: `rgb(242 183 5 / ${Math.round(opacity * 85)}%)`,
			width: 3,
			lineCap: "round",
			lineDash: [1, 9],
		}),
	});
}
