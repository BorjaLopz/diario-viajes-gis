import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
// Archivo con eje de anchura: normal para texto, estrecha para las fechas "estampadas"
import "@fontsource-variable/archivo/wdth.css";
import "./index.css";
import App from "./App.tsx";
import { ApiError } from "./api/client";
import AuthGate from "./components/AuthGate";
import { AUTH_QUERY_KEY } from "./hooks/useCurrentUser";

// Si cualquier petición responde 401, la sesión ha caducado (o se reinició el backend):
// se vuelve al login
function handleUnauthorized(error: Error): void {
	if (error instanceof ApiError && error.status === 401) {
		queryClient.setQueryData(AUTH_QUERY_KEY, null);
	}
}

const queryClient = new QueryClient({
	queryCache: new QueryCache({ onError: handleUnauthorized }),
	mutationCache: new MutationCache({ onError: handleUnauthorized }),
	defaultOptions: {
		queries: {
			// Los errores 4xx (sin sesión, no existe...) no se arreglan reintentando
			retry: (failureCount, error) =>
				!(error instanceof ApiError && error.status < 500) && failureCount < 3,
		},
	},
});

createRoot(document.getElementById("root")!).render(
	<StrictMode>
		<QueryClientProvider client={queryClient}>
			<AuthGate>
				<App />
			</AuthGate>
			<ReactQueryDevtools />
		</QueryClientProvider>
	</StrictMode>,
);
