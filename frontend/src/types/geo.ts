export interface Coordinates {
	latitude: number;
	longitude: number;
}

// [oeste, sur, este, norte] en grados (lon/lat)
export type LonLatExtent = [number, number, number, number];

// Destino al que mover el mapa; con extent se encuadra la zona entera (p. ej. una ciudad)
export interface MapTarget extends Coordinates {
	extent: LonLatExtent | null;
}
