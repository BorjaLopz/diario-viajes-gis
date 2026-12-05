// Genera dist/_redirects al compilar en Netlify: todo /api/* se reenvía al backend del NUC.
// La URL del backend llega por la variable de entorno BACKEND_URL (configurada en Netlify),
// así no queda escrita en el repositorio.
import { writeFileSync } from "node:fs";

const backendUrl = process.env.BACKEND_URL?.trim().replace(/\/+$/, "");

if (!backendUrl || !backendUrl.startsWith("https://")) {
	console.error(
		"Falta BACKEND_URL (p. ej. https://nuc.tu-tailnet.ts.net) en las variables de Netlify",
	);
	process.exit(1);
}

// 200 = proxy (la URL del navegador no cambia); "!" = aunque exista un archivo con esa ruta
// Las rutas de passkeys de Spring Security (/webauthn/* y /login/webauthn) van fuera de /api
writeFileSync(
	"dist/_redirects",
	[
		`/api/*  ${backendUrl}/api/:splat  200!`,
		`/webauthn/*  ${backendUrl}/webauthn/:splat  200!`,
		`/login/webauthn  ${backendUrl}/login/webauthn  200!`,
		"",
	].join("\n"),
);
console.log(`Proxy /api/* -> ${backendUrl}/api/`);
