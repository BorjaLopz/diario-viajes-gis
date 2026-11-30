import { useQuery } from "@tanstack/react-query";
import type { UseQueryResult } from "@tanstack/react-query";
import { fetchStats } from "../api/stats";
import type { Stats } from "../types/stats";

export const STATS_QUERY_KEY = ["stats"];

// year null = resumen de todo el diario. Sin staleTime: se recalcula cada vez que se abre,
// así refleja las visitas añadidas desde la última vez
export function useStats(year: number | null): UseQueryResult<Stats, Error> {
	return useQuery({
		queryKey: [...STATS_QUERY_KEY, year ?? "all"],
		queryFn: () => fetchStats(year),
	});
}
