import type { LoginRequest, User } from "../types/auth";
import { ApiError, apiRequest } from "./client";

// Usuario de la sesión actual; null si no hay sesión (el backend responde 401)
export async function fetchCurrentUser(): Promise<User | null> {
	try {
		return await apiRequest<User>("/api/auth/me");
	} catch (error) {
		if (error instanceof ApiError && error.status === 401) {
			return null;
		}
		throw error;
	}
}

export function login(request: LoginRequest): Promise<User> {
	return apiRequest<User>("/api/auth/login", {
		method: "POST",
		body: JSON.stringify(request),
	});
}

export function logout(): Promise<void> {
	return apiRequest<void>("/api/auth/logout", { method: "POST" });
}
