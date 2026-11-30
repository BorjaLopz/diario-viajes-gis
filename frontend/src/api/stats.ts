import type { Stats } from "../types/stats";
import { apiRequest } from "./client";

// year null = resumen de todo el diario
export function fetchStats(year: number | null): Promise<Stats> {
	return apiRequest<Stats>(year === null ? "/api/stats" : `/api/stats?year=${year}`);
}
