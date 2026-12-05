import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

const LOCAL_BACKEND_URL = "http://localhost:8080";

// Destino del proxy /api en desarrollo:
// - "npm run dev": el backend local (http://localhost:8080).
// - "npm run dev:remote": el backend del NUC, con los datos y las fotos reales. Su URL sale de
//   BACKEND_URL en frontend/.env.local (ignorado por git: la URL del NUC no va al repositorio).
function backendUrl(mode: string): string {
	if (mode !== "remote") {
		return LOCAL_BACKEND_URL;
	}
	// Prefijo "" para leer también variables sin VITE_; aun así no llegan al navegador,
	// porque solo se usan aquí, en la configuración
	const { BACKEND_URL } = loadEnv(mode, process.cwd(), "");
	if (!BACKEND_URL?.startsWith("https://")) {
		throw new Error(
			"Falta BACKEND_URL en frontend/.env.local (p. ej. BACKEND_URL=https://nuc.<tailnet>.ts.net)",
		);
	}
	return BACKEND_URL;
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
	plugins: [react()],
	server: {
		// /webauthn y /login/webauthn: las rutas de passkeys de Spring Security (fuera de /api)
		proxy: Object.fromEntries(
			["/api", "/webauthn", "/login/webauthn"].map((path) => [
				path,
				{
					target: backendUrl(mode),
					// Cambia la cabecera Host al del destino: Tailscale Funnel la necesita para enrutar
					changeOrigin: true,
				},
			]),
		),
	},
}));
