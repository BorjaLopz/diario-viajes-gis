import { useStoredPreference } from "./useStoredPreference";

export type MapStyle = "dark" | "light";
const MAP_STYLES = ["dark", "light"] as const;

// Mapa base: oscuro (CARTO Dark Matter) o claro (OSM). Independiente del tema de la app
export function useMapStyle(): [MapStyle, (style: MapStyle) => void] {
	return useStoredPreference<MapStyle>("diario.mapStyle", MAP_STYLES, "dark");
}
