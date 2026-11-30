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

export async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
	const response = await fetch(path, {
		...init,
		headers: { "Content-Type": "application/json", ...init?.headers },
	});
	if (!response.ok) {
		throw await toApiError(response);
	}
	// 204 No Content (p. ej. al borrar): no hay cuerpo que leer
	if (response.status === 204) {
		return undefined as T;
	}
	return (await response.json()) as T;
}
