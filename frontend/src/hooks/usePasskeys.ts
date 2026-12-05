import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { UseMutationResult, UseQueryResult } from "@tanstack/react-query";
import { fetchPasskeyLoginOptions, loginWithPasskey, registerPasskey } from "../api/passkeys";
import { AUTH_QUERY_KEY } from "./useCurrentUser";

// Este navegador ya activó la huella: el login la ofrece primero. Es solo una pista (el
// navegador no deja saber si hay passkey sin pedirla), así que si falla no pasa nada
const PASSKEY_HINT_KEY = "diario.passkey";

export function hasPasskeyHint(): boolean {
	try {
		return localStorage.getItem(PASSKEY_HINT_KEY) === "1";
	} catch {
		return false;
	}
}

function savePasskeyHint(): void {
	try {
		localStorage.setItem(PASSKEY_HINT_KEY, "1");
	} catch {
		// Sin almacenamiento (modo privado): el botón de huella sigue estando, solo que segundo
	}
}

export function useRegisterPasskey(): UseMutationResult<void, Error, void> {
	return useMutation({ mutationFn: registerPasskey, onSuccess: savePasskeyHint });
}

const LOGIN_OPTIONS_QUERY_KEY = ["passkeys", "loginOptions"];
// El reto caduca a los 5 minutos en el backend: se renueva antes
const LOGIN_OPTIONS_REFRESH_MS = 4 * 60 * 1000;

// Opciones para entrar, pedidas al abrir el login (ver fetchPasskeyLoginOptions)
export function usePasskeyLoginOptions(
	enabled: boolean,
): UseQueryResult<PublicKeyCredentialRequestOptions, Error> {
	return useQuery({
		queryKey: LOGIN_OPTIONS_QUERY_KEY,
		queryFn: fetchPasskeyLoginOptions,
		enabled,
		staleTime: LOGIN_OPTIONS_REFRESH_MS,
		refetchInterval: LOGIN_OPTIONS_REFRESH_MS,
		gcTime: 0,
		retry: false,
	});
}

export function usePasskeyLogin(): UseMutationResult<
	void,
	Error,
	PublicKeyCredentialRequestOptions | undefined
> {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: loginWithPasskey,
		// La sesión ya está en la cookie: se vuelve a pedir "quién soy" y AuthGate muestra la app
		onSuccess: () => {
			savePasskeyHint();
			return queryClient.invalidateQueries({ queryKey: AUTH_QUERY_KEY });
		},
		// Cada reto vale para un intento: si falla, se prepara otro para el siguiente toque
		onError: () => queryClient.invalidateQueries({ queryKey: LOGIN_OPTIONS_QUERY_KEY }),
	});
}
