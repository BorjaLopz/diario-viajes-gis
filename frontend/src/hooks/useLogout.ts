import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { UseMutationResult } from "@tanstack/react-query";
import { logout } from "../api/auth";
import { AUTH_QUERY_KEY } from "./useCurrentUser";

export function useLogout(): UseMutationResult<void, Error, void> {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: logout,
		onSuccess: () => {
			// Se borra todo lo cacheado (lugares, fotos...) para que no quede a la vista
			queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== AUTH_QUERY_KEY[0] });
			// Al salir, Spring borra también el token CSRF: se vuelve a pedir "quién soy", que
			// responde 401 (se muestra el login) y deja un token nuevo para poder entrar otra vez
			return queryClient.resetQueries({ queryKey: AUTH_QUERY_KEY });
		},
	});
}
