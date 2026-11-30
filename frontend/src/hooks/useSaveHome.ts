import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { UseMutationResult } from "@tanstack/react-query";
import { saveHome } from "../api/home";
import type { Home, HomeRequest } from "../types/home";
import { HOME_QUERY_KEY } from "./useHome";
import { STATS_QUERY_KEY } from "./useStats";

export function useSaveHome(): UseMutationResult<Home, Error, HomeRequest> {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: saveHome,
		// Los kilómetros de los resúmenes dependen de la casa
		onSuccess: () =>
			Promise.all([
				queryClient.invalidateQueries({ queryKey: HOME_QUERY_KEY }),
				queryClient.invalidateQueries({ queryKey: STATS_QUERY_KEY }),
			]),
	});
}
