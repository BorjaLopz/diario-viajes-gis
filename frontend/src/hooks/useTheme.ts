import { useEffect } from "react";
import { useStoredPreference } from "./useStoredPreference";

export type Theme = "dark" | "light";
const THEMES = ["dark", "light"] as const;
// Mismo nombre que lee el script de index.html (aplica el tema antes de pintar)
const THEME_KEY = "diario.theme";
// Barra del navegador del móvil: el fondo de cada tema (--mount-sunken)
const THEME_COLORS: Record<Theme, string> = { dark: "#18191c", light: "#ecebe6" };

// Tema de la app: oscuro antracita por defecto, claro opcional (data-theme en <html>)
export function useTheme(): [Theme, (theme: Theme) => void] {
	const [theme, setTheme] = useStoredPreference<Theme>(THEME_KEY, THEMES, "dark");
	useEffect(() => {
		const root = document.documentElement;
		if (theme === "light") {
			root.dataset.theme = "light";
		} else {
			delete root.dataset.theme;
		}
		document
			.querySelector('meta[name="theme-color"]')
			?.setAttribute("content", THEME_COLORS[theme]);
	}, [theme]);
	return [theme, setTheme];
}
