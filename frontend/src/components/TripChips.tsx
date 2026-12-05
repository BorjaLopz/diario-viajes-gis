import type { JSX } from "react";
import type { Trip } from "../types/trip";
import MarkerIcon from "./MarkerIcon";
import styles from "./TripChips.module.css";

interface TripChipsProps {
	trips: Trip[];
	placeCount: number;
	activeTripId: number | null;
	// null = ver todos
	onSelect: (tripId: number | null) => void;
}

// Filtro por viaje bajo el buscador: un chip por viaje con su chincheta; se desliza en horizontal
function TripChips({ trips, placeCount, activeTripId, onSelect }: TripChipsProps): JSX.Element {
	return (
		<div className={styles.chips} role="group" aria-label="Filtrar por viaje">
			<button
				type="button"
				className={styles.chip}
				aria-pressed={activeTripId === null}
				onClick={() => onSelect(null)}
			>
				Todos <span className={styles.count}>{placeCount}</span>
			</button>
			{trips.map((trip) => (
				<button
					key={trip.id}
					type="button"
					className={styles.chip}
					aria-pressed={trip.id === activeTripId}
					onClick={() => onSelect(trip.id === activeTripId ? null : trip.id)}
				>
					<MarkerIcon color={trip.color} shape={trip.markerShape} size={20} />
					{trip.name}
				</button>
			))}
		</div>
	);
}

export default TripChips;
