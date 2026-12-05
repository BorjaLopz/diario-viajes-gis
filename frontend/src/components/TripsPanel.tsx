import { useState } from "react";
import type { JSX } from "react";
import type { Place } from "../types/place";
import type { Trip } from "../types/trip";
import type { NewVisitDefaults } from "../types/visit";
import { formatDateRange } from "../utils/formatDateRange";
import { todayIsoDate } from "../utils/visitDateInput";
import ActionMenu from "./ActionMenu";
import MarkerIcon from "./MarkerIcon";
import SidePanel from "./SidePanel";
import TripDetail from "./TripDetail";
import TripForm from "./TripForm";
import TripPlacePicker from "./TripPlacePicker";
import styles from "./TripsPanel.module.css";

interface TripsPanelProps {
	trips: Trip[];
	places: Place[];
	placeCountByTrip: ReadonlyMap<number, number>;
	onClose: () => void;
	onShowTrip: (tripId: number) => void;
	onOpenVisit: (placeId: number, visitId: number) => void;
	// Alta de una visita del viaje en un lugar guardado o en uno nuevo marcado en el mapa
	onAddVisit: (placeId: number, defaults: NewVisitDefaults) => void;
	onAddVisitOnMap: (defaults: NewVisitDefaults) => void;
}

// Qué muestra el panel: la lista, el alta de un viaje o, de un viaje concreto, su ficha,
// su edición o la elección del lugar de una visita nueva
type TripsView =
	{ kind: "list" } | { kind: "create" } | { kind: "detail" | "edit" | "pickPlace"; tripId: number };

const LIST_VIEW: TripsView = { kind: "list" };

// La visita nueva de un viaje empieza hoy si el viaje está en curso; si no, el primer día
function newVisitDefaults(trip: Trip): NewVisitDefaults {
	const today = todayIsoDate();
	const isOngoing = trip.startDate <= today && today <= trip.endDate;
	return { date: isOngoing ? today : trip.startDate, tripId: trip.id };
}

function placeCountLabel(count: number): string {
	return count === 1 ? "1 lugar" : `${count} lugares`;
}

// Viajes: la lista, la ficha de cada uno (su itinerario) y su alta y edición
function TripsPanel({
	trips,
	places,
	placeCountByTrip,
	onClose,
	onShowTrip,
	onOpenVisit,
	onAddVisit,
	onAddVisitOnMap,
}: TripsPanelProps): JSX.Element {
	const [view, setView] = useState<TripsView>(LIST_VIEW);
	const showList = (): void => setView(LIST_VIEW);
	// Se deriva del id: si el viaje se borra, se vuelve solo a la lista
	const trip =
		"tripId" in view ? (trips.find((candidate) => candidate.id === view.tripId) ?? null) : null;

	if (view.kind === "create") {
		return (
			<SidePanel title="Nuevo viaje" onClose={onClose}>
				<TripForm trip={null} tripCount={trips.length} onDone={showList} />
			</SidePanel>
		);
	}

	if (trip) {
		const showDetail = (): void => setView({ kind: "detail", tripId: trip.id });
		const placeCount = placeCountByTrip.get(trip.id) ?? 0;
		const range = formatDateRange(trip.startDate, trip.endDate);

		if (view.kind === "edit") {
			return (
				<SidePanel title="Editar viaje" subtitle={range} onClose={onClose}>
					<TripForm key={trip.id} trip={trip} tripCount={trips.length} onDone={showDetail} />
				</SidePanel>
			);
		}

		if (view.kind === "pickPlace") {
			const defaults = newVisitDefaults(trip);
			return (
				<SidePanel title="¿Dónde?" subtitle={`Visita del viaje ${trip.name}`} onClose={onClose}>
					<TripPlacePicker
						places={places}
						onPick={(placeId) => onAddVisit(placeId, defaults)}
						onPickOnMap={() => onAddVisitOnMap(defaults)}
						onCancel={showDetail}
					/>
				</SidePanel>
			);
		}

		return (
			<SidePanel
				title={trip.name}
				subtitle={`${range} · ${placeCountLabel(placeCount)}`}
				titleAccessory={
					<span className={styles.titleMarker}>
						<MarkerIcon color={trip.color} shape={trip.markerShape} size={22} />
					</span>
				}
				actions={
					<ActionMenu
						label="Acciones del viaje"
						actions={[
							{ label: "Editar viaje", onSelect: () => setView({ kind: "edit", tripId: trip.id }) },
							...(placeCount > 0
								? [{ label: "Ver en el mapa", onSelect: () => onShowTrip(trip.id) }]
								: []),
						]}
					/>
				}
				onClose={onClose}
			>
				<TripDetail
					trip={trip}
					placesById={new Map(places.map((place) => [place.id, place]))}
					onBack={showList}
					onOpenVisit={onOpenVisit}
					onAddVisit={() => setView({ kind: "pickPlace", tripId: trip.id })}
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
					{trips.map((listedTrip) => (
						<li key={listedTrip.id}>
							<button
								type="button"
								className={styles.item}
								onClick={() => setView({ kind: "detail", tripId: listedTrip.id })}
							>
								<MarkerIcon color={listedTrip.color} shape={listedTrip.markerShape} size={32} />
								<span className={styles.body}>
									<span className={styles.name}>{listedTrip.name}</span>
									<span className={styles.meta}>
										{formatDateRange(listedTrip.startDate, listedTrip.endDate)} ·{" "}
										{placeCountLabel(placeCountByTrip.get(listedTrip.id) ?? 0)}
									</span>
								</span>
								<span className={styles.chevron} aria-hidden="true">
									›
								</span>
							</button>
						</li>
					))}
				</ul>
			)}
		</SidePanel>
	);
}

export default TripsPanel;
