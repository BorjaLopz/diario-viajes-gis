import { ApiError, apiRequest } from "./client";

/*
 * Passkeys (WebAuthn): entrar con la huella o la cara del dispositivo.
 *
 * El backend (Spring Security) manda las opciones en JSON con los binarios en base64url; la API
 * del navegador (navigator.credentials) los quiere como ArrayBuffer, y al revés con la
 * respuesta. Las rutas son las de Spring Security, fuera de /api.
 */

// Lo que hace falta de las opciones del backend; el resto se pasa tal cual al navegador
interface CredentialDescriptorJson {
	id: string;
	type: PublicKeyCredentialType;
	transports?: AuthenticatorTransport[];
}

interface CreationOptionsJson extends Omit<
	PublicKeyCredentialCreationOptions,
	"challenge" | "user" | "excludeCredentials"
> {
	challenge: string;
	user: { id: string; name: string; displayName: string };
	excludeCredentials?: CredentialDescriptorJson[];
}

interface RequestOptionsJson extends Omit<
	PublicKeyCredentialRequestOptions,
	"challenge" | "allowCredentials"
> {
	challenge: string;
	allowCredentials?: CredentialDescriptorJson[];
}

function toBase64Url(buffer: ArrayBuffer): string {
	const binary = String.fromCharCode(...new Uint8Array(buffer));
	return btoa(binary).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
}

function fromBase64Url(value: string): ArrayBuffer {
	const binary = atob(value.replace(/-/g, "+").replace(/_/g, "/"));
	const bytes = new Uint8Array(binary.length);
	for (let index = 0; index < binary.length; index++) {
		bytes[index] = binary.charCodeAt(index);
	}
	return bytes.buffer;
}

function decodeDescriptors(
	descriptors: CredentialDescriptorJson[] | undefined,
): PublicKeyCredentialDescriptor[] {
	return (descriptors ?? []).map((descriptor) => ({
		...descriptor,
		id: fromBase64Url(descriptor.id),
	}));
}

// El navegador soporta passkeys (no garantiza que este dispositivo tenga una registrada)
export function isPasskeySupported(): boolean {
	return typeof window !== "undefined" && "PublicKeyCredential" in window;
}

// Qué es este dispositivo, para el nombre de la passkey ("Android", "iPhone"...)
function deviceLabel(): string {
	const userAgent = navigator.userAgent;
	const known = ["iPhone", "iPad", "Android", "Mac", "Windows", "Linux"];
	return known.find((name) => userAgent.includes(name)) ?? "Dispositivo";
}

/*
 * Errores del navegador que el usuario debe entender. NotAllowedError es "cancelado o sin
 * passkey"; InvalidStateError en el registro, que este dispositivo ya la tiene.
 */
export class PasskeyError extends Error {
	constructor(message: string) {
		super(message);
		this.name = "PasskeyError";
	}
}

function browserError(error: unknown, action: "register" | "login"): Error {
	if (error instanceof DOMException) {
		if (error.name === "InvalidStateError" && action === "register") {
			return new PasskeyError("La huella ya está activada en este dispositivo.");
		}
		if (error.name === "NotAllowedError" || error.name === "AbortError") {
			// El detalle del navegador ayuda a saber si fue cancelar, no tener passkey o un bloqueo
			return new PasskeyError(
				(action === "login"
					? "No se ha podido usar la huella. Si no la has activado en este dispositivo, entra con la contraseña."
					: "Se ha cancelado la activación.") + ` (${error.name}: ${error.message})`,
			);
		}
	}
	return error instanceof Error ? error : new Error(String(error));
}

// Activar la huella en este dispositivo (con la sesión ya iniciada)
export async function registerPasskey(): Promise<void> {
	const options = await apiRequest<CreationOptionsJson>("/webauthn/register/options", {
		method: "POST",
	});
	let credential: PublicKeyCredential;
	try {
		credential = (await navigator.credentials.create({
			publicKey: {
				...options,
				challenge: fromBase64Url(options.challenge),
				user: { ...options.user, id: fromBase64Url(options.user.id) },
				excludeCredentials: decodeDescriptors(options.excludeCredentials),
			},
		})) as PublicKeyCredential;
	} catch (error) {
		throw browserError(error, "register");
	}
	const response = credential.response as AuthenticatorAttestationResponse;
	const result = await apiRequest<{ success: boolean }>("/webauthn/register", {
		method: "POST",
		body: JSON.stringify({
			publicKey: {
				label: deviceLabel(),
				credential: {
					id: credential.id,
					rawId: toBase64Url(credential.rawId),
					type: credential.type,
					response: {
						attestationObject: toBase64Url(response.attestationObject),
						clientDataJSON: toBase64Url(response.clientDataJSON),
						transports: response.getTransports?.() ?? [],
					},
					clientExtensionResults: credential.getClientExtensionResults(),
					authenticatorAttachment: credential.authenticatorAttachment,
				},
			},
		}),
	});
	if (!result.success) {
		throw new Error("No se ha podido activar la huella.");
	}
}

/*
 * Opciones para entrar (con el reto que el backend guarda en la sesión). Se piden por adelantado,
 * al abrir el login: los navegadores del móvil solo dejan pedir la huella justo después de un
 * toque, y esperar antes la ida y vuelta al backend puede hacer que la rechacen.
 */
export async function fetchPasskeyLoginOptions(): Promise<PublicKeyCredentialRequestOptions> {
	const options = await apiRequest<RequestOptionsJson>("/webauthn/authenticate/options", {
		method: "POST",
	});
	return {
		...options,
		challenge: fromBase64Url(options.challenge),
		allowCredentials: decodeDescriptors(options.allowCredentials),
	};
}

// Entrar con la huella. Si va bien, el backend deja la sesión iniciada en la cookie.
// Sin opciones preparadas, se piden ahora (puede fallar en algunos móviles, ver arriba)
export async function loginWithPasskey(
	prepared?: PublicKeyCredentialRequestOptions,
): Promise<void> {
	const options = prepared ?? (await fetchPasskeyLoginOptions());
	let credential: PublicKeyCredential;
	try {
		credential = (await navigator.credentials.get({ publicKey: options })) as PublicKeyCredential;
	} catch (error) {
		throw browserError(error, "login");
	}
	const response = credential.response as AuthenticatorAssertionResponse;
	try {
		await apiRequest<unknown>("/login/webauthn", {
			method: "POST",
			body: JSON.stringify({
				id: credential.id,
				rawId: toBase64Url(credential.rawId),
				credType: credential.type,
				response: {
					authenticatorData: toBase64Url(response.authenticatorData),
					clientDataJSON: toBase64Url(response.clientDataJSON),
					signature: toBase64Url(response.signature),
					userHandle: response.userHandle ? toBase64Url(response.userHandle) : undefined,
				},
				clientExtensionResults: credential.getClientExtensionResults(),
				authenticatorAttachment: credential.authenticatorAttachment,
			}),
		});
	} catch (error) {
		// 401: la passkey no es válida (p. ej. se borró en el servidor)
		if (error instanceof ApiError && error.status === 401) {
			throw new PasskeyError("No se ha reconocido esta huella. Entra con la contraseña.");
		}
		throw error;
	}
}
