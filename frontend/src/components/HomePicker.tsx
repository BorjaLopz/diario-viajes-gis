import { useState } from "react";
import type { JSX } from "react";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import { usePlaceSearch } from "../hooks/usePlaceSearch";
import { useSaveHome } from "../hooks/useSaveHome";
import type { SearchResult } from "../types/search";
import styles from "./HomePicker.module.css";

const SEARCH_DEBOUNCE_MS = 300;
const NO_RESULTS: SearchResult[] = [];

interface HomePickerProps {
	onSaved?: () => void;
}

// Buscador para indicar la casa (punto de salida de los viajes) con Photon
function HomePicker({ onSaved }: HomePickerProps): JSX.Element {
	const [query, setQuery] = useState("");
	const debouncedQuery = useDebouncedValue(query, SEARCH_DEBOUNCE_MS);
	const { data: results = NO_RESULTS, isFetching } = usePlaceSearch(debouncedQuery);
	const saveHome = useSaveHome();

	function choose(result: SearchResult): void {
		saveHome.mutate(
			{
				// Mejor la ciudad que la calle exacta: es lo que se enseña en el resumen
				name: result.city ?? result.name,
				latitude: result.latitude,
				longitude: result.longitude,
			},
			{ onSuccess: onSaved },
		);
	}

	return (
		<div className={styles.picker}>
			<input
				type="search"
				className={styles.input}
				placeholder="Tu ciudad o tu calle..."
				aria-label="Buscar tu casa"
				value={query}
				disabled={saveHome.isPending}
				onChange={(event) => setQuery(event.target.value)}
			/>
			{isFetching && <p className={styles.status}>Buscando...</p>}
			{saveHome.isError && (
				<p className={styles.status} role="alert">
					No se pudo guardar. Inténtalo de nuevo.
				</p>
			)}
			{results.length > 0 && (
				<ul className={styles.results}>
					{results.map((result) => (
						<li key={result.id}>
							<button
								type="button"
								className={styles.result}
								disabled={saveHome.isPending}
								onClick={() => choose(result)}
							>
								<span>{result.name}</span>
								{result.description && (
									<span className={styles.description}>{result.description}</span>
								)}
							</button>
						</li>
					))}
				</ul>
			)}
		</div>
	);
}

export default HomePicker;
