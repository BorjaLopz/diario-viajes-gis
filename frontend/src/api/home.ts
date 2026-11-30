import type { Home, HomeRequest } from "../types/home";
import { apiRequest } from "./client";

// El backend responde 204 (sin cuerpo) mientras no se haya indicado la casa
export async function fetchHome(): Promise<Home | null> {
	return (await apiRequest<Home | undefined>("/api/home")) ?? null;
}

export function saveHome(request: HomeRequest): Promise<Home> {
	return apiRequest<Home>("/api/home", {
		method: "PUT",
		body: JSON.stringify(request),
	});
}
