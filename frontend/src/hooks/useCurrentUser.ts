import { useQuery } from "@tanstack/react-query";
import type { UseQueryResult } from "@tanstack/react-query";
import { fetchCurrentUser } from "../api/auth";
import type { User } from "../types/auth";

export const AUTH_QUERY_KEY = ["auth"];

// data null = sin sesión. No caduca sola: cambia al entrar, al salir o si la API responde 401
export function useCurrentUser(): UseQueryResult<User | null, Error> {
	return useQuery({ queryKey: AUTH_QUERY_KEY, queryFn: fetchCurrentUser, staleTime: Infinity });
}
