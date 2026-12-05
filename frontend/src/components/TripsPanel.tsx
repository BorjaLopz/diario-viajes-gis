import { useState } from "react";
import type { JSX } from "react";
import type { Trip } from "../types/trip";
import { formatDateRange } from "../utils/formatDateRange";
import MarkerIcon from "./MarkerIcon";
import SidePanel from "./SidePanel";
import TripForm from "./TripForm";
import buttons from "../styles/buttons.module.css";
import styles from "./TripsPanel.module.css";

interface TripsPanelProps {
	trips: Trip[];
	placeCountByTrip: ReadonlyMap<number, number>;
	onClose: () => void;
	onShowTrip: (tripId: number) => void;
}

// Qué muestra el panel: la lista, el alta de un viaje o la edición de uno
type TripsView = { kind: "list" } | { kind: "create" } | { kind: "edit"; tripId: number };

const LIST_VIEW: TripsView = { kind: "list" };

// Lista de viajes: crear uno nuevo, cambiar nombre, fechas, color y forma de la chincheta
function TripsPanel({
	trips,
	placeCountByTrip,
	onClose,
	onShowTrip,
}: TripsPanelProps): JSX.Element {
	const [view, setView] = useState<TripsView>(LIST_VIEW);
	const showList = (): void => setView(LIST_VIEW);
	// Se deriva del id: si el viaje se borra, se vuelve solo a la lista
	const editingTrip =
		view.kind === "edit" ? (trips.find((trip) => trip.id === view.tripId) ?? null) : null;

	if (view.kind === "create") {
		return (
			<SidePanel title="Nuevo viaje" onClose={onClose}>
				<TripForm trip={null} tripCount={trips.length} onDone={showList} />
			</SidePanel>
		);
	}

	if (editingTrip) {
		return (
			<SidePanel
				title="Editar viaje"
				subtitle={formatDateRange(editingTrip.startDate, editingTrip.endDate)}
				onClose={onClose}
			>
				<TripForm
					key={editingTrip.id}
					trip={editingTrip}
					tripCount={trips.length}
					onDone={showList}
				/>
			</SidePanel>
		);
	}

	return (
		<SidePanel title="Viajes" subtitle={`${trips.length} viajes`} onClose={onClose}>
			<button type="button" className={styles.newTrip} onClick={() => setView({ kind: "create" })}>
				+ Nuevo viaje
			</button>
			{trips.length === 0 ? (
				<p className={styles.empty}>
					Aún no hay viajes. Crea uno o impórtalos desde la Cronología de Google Maps.
				</p>
			) : (
				<ul className={styles.list}>
					{trips.map((trip) => {
						const placeCount = placeCountByTrip.get(trip.id) ?? 0;
						return (
							<li key={trip.id} className={styles.item}>
								<MarkerIcon color={trip.color} shape={trip.markerShape} size={32} />
								<div className={styles.body}>
									<span className={styles.name}>{trip.name}</span>
									<span className={styles.meta}>
										{formatDateRange(trip.startDate, trip.endDate)} · {placeCount}{" "}
										{placeCount === 1 ? "lugar" : "lugares"}
									</span>
									<div className={styles.actions}>
										<button
											type="button"
											className={buttons.link}
											onClick={() => setView({ kind: "edit", tripId: trip.id })}
										>
											Editar
										</button>
										<button
											type="button"
											className={buttons.link}
											onClick={() => onShowTrip(trip.id)}
											disabled={placeCount === 0}
										>
											Ver en el mapa
										</button>
									</div>
								</div>
							</li>
						);
					})}
				</ul>
			)}
		</SidePanel>
	);
}

export default TripsPanel;
