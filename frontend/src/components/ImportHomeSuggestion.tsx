import type { JSX } from "react";
import { useHome } from "../hooks/useHome";
import { useReverseGeocode } from "../hooks/useReverseGeocode";
import { useSaveHome } from "../hooks/useSaveHome";
import type { Coordinates } from "../types/geo";
import styles from "./ImportPanel.module.css";

interface ImportHomeSuggestionProps {
	// Casa detectada en la Cronología
	home: Coordinates;
}

// Tras importar, propone guardar la casa detectada para calcular los kilómetros del resumen.
// Solo aparece si aún no hay casa guardada
function ImportHomeSuggestion({ home }: ImportHomeSuggestionProps): JSX.Element | null {
	const homeQuery = useHome();
	const needsHome = homeQuery.isSuccess && homeQuery.data === null;
	const { data: nearest, isPending } = useReverseGeocode(needsHome ? home : null);
	const saveHome = useSaveHome();

	if (!needsHome && !saveHome.isSuccess) {
		return null;
	}
	if (saveHome.isSuccess) {
		return <p className={styles.privacy}>Casa guardada: {saveHome.data.name}.</p>;
	}

	// Si Photon no responde, se guarda con un nombre genérico (se puede cambiar en el resumen)
	const name = nearest?.city ?? nearest?.name ?? "Casa";

	return (
		<div className={styles.homeSuggestion}>
			<p>
				Parece que tu casa está en <strong>{isPending ? "..." : name}</strong>. ¿La guardamos? Sirve
				para calcular los kilómetros de tus viajes en el resumen anual.
			</p>
			<button
				type="button"
				className={styles.homeButton}
				disabled={isPending || saveHome.isPending}
				onClick={() => saveHome.mutate({ name, ...home })}
			>
				Guardar como casa
			</button>
			{saveHome.isError && (
				<p className={styles.error} role="alert">
					No se pudo guardar la casa.
				</p>
			)}
		</div>
	);
}

export default ImportHomeSuggestion;
