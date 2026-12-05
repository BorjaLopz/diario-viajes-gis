import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { UseMutationResult } from "@tanstack/react-query";
import { loginWithPasskey, registerPasskey } from "../api/passkeys";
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

export function usePasskeyLogin(): UseMutationResult<void, Error, void> {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: loginWithPasskey,
		// La sesión ya está en la cookie: se vuelve a pedir "quién soy" y AuthGate muestra la app
		onSuccess: () => {
			savePasskeyHint();
			return queryClient.invalidateQueries({ queryKey: AUTH_QUERY_KEY });
		},
	});
}
