import { useQuery } from "@tanstack/react-query";
import type { UseQueryResult } from "@tanstack/react-query";
import { fetchHome } from "../api/home";
import type { Home } from "../types/home";

export const HOME_QUERY_KEY = ["home"];

// data null = aún no hay casa guardada
export function useHome(): UseQueryResult<Home | null, Error> {
	return useQuery({ queryKey: HOME_QUERY_KEY, queryFn: fetchHome });
}
