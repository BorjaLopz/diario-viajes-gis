import { useState } from "react";
import type { JSX } from "react";
import type { Place } from "../types/place";
import buttons from "../styles/buttons.module.css";
import form from "../styles/form.module.css";
import styles from "./TripPlacePicker.module.css";

// Con muchos lugares la lista se corta: para el resto, escribir en el buscador
const MAX_RESULTS = 40;

// Sin tildes ni mayúsculas: "evora" encuentra "Évora"
function normalize(text: string): string {
	return text
		.normalize("NFD")
		.replace(/\p{Diacritic}/gu, "")
		.toLowerCase();
}

interface TripPlacePickerProps {
	places: Place[];
	onPick: (placeId: number) => void;
	onPickOnMap: () => void;
	onCancel: () => void;
}

// Primer paso de "Añadir visita a este viaje": elegir un lugar guardado o uno nuevo en el mapa
function TripPlacePicker({
	places,
	onPick,
	onPickOnMap,
	onCancel,
}: TripPlacePickerProps): JSX.Element {
	const [query, setQuery] = useState("");
	const needle = normalize(query.trim());
	const matches = places
		.filter(
			(place) => needle === "" || normalize(`${place.name} ${place.city ?? ""}`).includes(needle),
		)
		.sort((a, b) => a.name.localeCompare(b.name, "es"))
		.slice(0, MAX_RESULTS);

	return (
		<>
			<button type="button" className={`${buttons.link} ${styles.back}`} onClick={onCancel}>
				← Volver al viaje
			</button>

			<button type="button" className={styles.onMap} onClick={onPickOnMap}>
				<span className={styles.onMapTitle}>Lugar nuevo</span>
				<span className={styles.onMapHint}>Lo marcas tocando el mapa</span>
			</button>

			<label className={`${form.field} ${styles.search}`}>
				O elige uno guardado
				<input
					type="search"
					placeholder="Buscar por nombre o ciudad"
					value={query}
					onChange={(event) => setQuery(event.target.value)}
				/>
			</label>

			{matches.length === 0 ? (
				<p className={styles.empty}>Ningún lugar coincide.</p>
			) : (
				<ul className={styles.list}>
					{matches.map((place) => (
						<li key={place.id}>
							<button type="button" className={styles.place} onClick={() => onPick(place.id)}>
								<span className={styles.name}>{place.name}</span>
								{place.city && <span className={styles.city}>{place.city}</span>}
							</button>
						</li>
					))}
				</ul>
			)}
		</>
	);
}

export default TripPlacePicker;
