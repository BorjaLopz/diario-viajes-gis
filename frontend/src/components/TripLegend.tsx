import { useState } from "react";
import type { JSX } from "react";
import type { Trip } from "../types/trip";
import MarkerIcon from "./MarkerIcon";
import styles from "./TripLegend.module.css";

// En el móvil empieza plegada para no tapar el mapa
const MOBILE_QUERY = "(max-width: 640px)";

interface TripLegendProps {
	trips: Trip[];
	placeCountByTrip: ReadonlyMap<number, number>;
	activeTripId: number | null;
	// null = ver todos
	onSelect: (tripId: number | null) => void;
	// Abre el panel para cambiar nombre, color y forma de los viajes
	onEdit: () => void;
}

// Leyenda de chinchetas por viaje: cada fila filtra el mapa a ese viaje, y desde aquí se
// abre su edición (es el único punto de entrada a los viajes, para no duplicarlo arriba)
function TripLegend({
	trips,
	placeCountByTrip,
	activeTripId,
	onSelect,
	onEdit,
}: TripLegendProps): JSX.Element {
	const [isOpen, setIsOpen] = useState(() => !window.matchMedia(MOBILE_QUERY).matches);
	const activeTrip = trips.find((trip) => trip.id === activeTripId) ?? null;

	return (
		<details
			className={styles.legend}
			open={isOpen}
			onToggle={(event) => setIsOpen(event.currentTarget.open)}
		>
			<summary className={styles.summary}>
				{activeTrip ? (
					<>
						<MarkerIcon color={activeTrip.color} shape={activeTrip.markerShape} size={20} />
						<span className={styles.summaryText}>{activeTrip.name}</span>
					</>
				) : (
					<span className={styles.summaryText}>Viajes</span>
				)}
				<span className={styles.count}>{trips.length}</span>
			</summary>

			<ul className={styles.list}>
				{activeTrip && (
					<li>
						<button type="button" className={styles.showAll} onClick={() => onSelect(null)}>
							Ver todos los lugares
						</button>
					</li>
				)}
				{trips.map((trip) => (
					<li key={trip.id}>
						<button
							type="button"
							className={styles.item}
							aria-pressed={trip.id === activeTripId}
							onClick={() => onSelect(trip.id === activeTripId ? null : trip.id)}
						>
							<MarkerIcon color={trip.color} shape={trip.markerShape} size={22} />
							<span className={styles.name}>{trip.name}</span>
							<span className={styles.places}>{placeCountByTrip.get(trip.id) ?? 0}</span>
						</button>
					</li>
				))}
			</ul>
			<button type="button" className={styles.edit} onClick={onEdit}>
				<svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
					<path
						d="M10.5 2.5l3 3L5 14H2v-3z"
						fill="none"
						stroke="currentColor"
						strokeWidth="1.5"
						strokeLinejoin="round"
					/>
				</svg>
				Editar viajes
			</button>
		</details>
	);
}

export default TripLegend;
