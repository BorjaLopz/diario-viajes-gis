import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { UseMutationResult } from "@tanstack/react-query";
import { login } from "../api/auth";
import type { LoginRequest, User } from "../types/auth";
import { AUTH_QUERY_KEY } from "./useCurrentUser";

export function useLogin(): UseMutationResult<User, Error, LoginRequest> {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: login,
		// Con el usuario en la caché, AuthGate muestra la app sin otra petición
		onSuccess: (user) => queryClient.setQueryData(AUTH_QUERY_KEY, user),
	});
}
