// Formato estándar de error que devuelve el backend (RFC 9457)
interface ProblemDetail {
	title?: string;
	status?: number;
	detail?: string;
	errors?: Record<string, string>;
}

export class ApiError extends Error {
	readonly status: number;
	readonly fieldErrors: Record<string, string>;

	constructor(status: number, message: string, fieldErrors: Record<string, string> = {}) {
		super(message);
		this.name = "ApiError";
		this.status = status;
		this.fieldErrors = fieldErrors;
	}
}

async function toApiError(response: Response): Promise<ApiError> {
	// Si el cuerpo no es JSON (p. ej. el backend está caído y responde el proxy), se usa un mensaje genérico
	const problem = (await response.json().catch(() => null)) as ProblemDetail | null;
	return new ApiError(
		response.status,
		problem?.detail ?? `Error ${response.status}`,
		problem?.errors,
	);
}

export function getFieldErrors(error: Error | null): Record<string, string> {
	return error instanceof ApiError ? error.fieldErrors : {};
}

// Métodos que no modifican nada: no necesitan el token CSRF
const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

// El backend deja el token CSRF en esta cookie (legible desde JS a propósito) y espera que se
// devuelva en la cabecera X-XSRF-TOKEN. Otra web no puede leer nuestras cookies, así que no
// puede falsificar la cabecera
function readCsrfToken(): string | null {
	const match = document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]*)/);
	return match ? decodeURIComponent(match[1]) : null;
}

export async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
	// Solo los cuerpos JSON (string) llevan este Content-Type; con FormData lo pone el navegador
	const headers = new Headers(init?.headers);
	if (typeof init?.body === "string" && !headers.has("Content-Type")) {
		headers.set("Content-Type", "application/json");
	}
	const method = (init?.method ?? "GET").toUpperCase();
	const csrfToken = SAFE_METHODS.has(method) ? null : readCsrfToken();
	if (csrfToken) {
		headers.set("X-XSRF-TOKEN", csrfToken);
	}
	const response = await fetch(path, { ...init, headers });
	if (!response.ok) {
		throw await toApiError(response);
	}
	// 204 No Content (p. ej. al borrar): no hay cuerpo que leer
	if (response.status === 204) {
		return undefined as T;
	}
	return (await response.json()) as T;
}
