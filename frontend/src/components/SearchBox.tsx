import { useState } from "react";
import type { FormEvent, JSX } from "react";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import { usePlaceSearch } from "../hooks/usePlaceSearch";
import type { SearchResult } from "../types/search";
import styles from "./SearchBox.module.css";

const SEARCH_DEBOUNCE_MS = 300;
const NO_RESULTS: SearchResult[] = [];

interface SearchBoxProps {
	onSelect: (result: SearchResult) => void;
}

function SearchBox({ onSelect }: SearchBoxProps): JSX.Element {
	const [query, setQuery] = useState("");
	const [showResults, setShowResults] = useState(false);
	const debouncedQuery = useDebouncedValue(query, SEARCH_DEBOUNCE_MS);
	const {
		data: results = NO_RESULTS,
		isFetching,
		isError,
		isSuccess,
	} = usePlaceSearch(debouncedQuery);

	function selectResult(result: SearchResult): void {
		setShowResults(false);
		onSelect(result);
	}

	// Enter elige el primer resultado
	function handleSubmit(event: FormEvent<HTMLFormElement>): void {
		event.preventDefault();
		const [firstResult] = results;
		if (firstResult) {
			selectResult(firstResult);
		}
	}

	let statusMessage: string | null = null;
	if (isFetching) {
		statusMessage = "Buscando...";
	} else if (isError) {
		statusMessage = "No se pudo buscar. Inténtalo de nuevo.";
	} else if (isSuccess && results.length === 0) {
		statusMessage = "Sin resultados.";
	}

	return (
		<form className={styles.searchBox} role="search" onSubmit={handleSubmit}>
			<input
				type="search"
				className={styles.input}
				placeholder="Buscar un sitio..."
				aria-label="Buscar un sitio"
				value={query}
				onChange={(event) => {
					setQuery(event.target.value);
					setShowResults(true);
				}}
			/>

			{showResults && (statusMessage || results.length > 0) && (
				<div className={styles.panel}>
					{statusMessage && <p className={styles.status}>{statusMessage}</p>}
					{results.length > 0 && (
						<ul className={styles.results}>
							{results.map((result) => (
								<li key={result.id}>
									<button
										type="button"
										className={styles.result}
										onClick={() => selectResult(result)}
									>
										<span>{result.name}</span>
										{result.description && (
											<span className={styles.resultDescription}>{result.description}</span>
										)}
									</button>
								</li>
							))}
						</ul>
					)}
				</div>
			)}
		</form>
	);
}

export default SearchBox;
