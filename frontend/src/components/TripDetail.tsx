import type { JSX } from "react";
import type { Place } from "../types/place";
import type { Trip } from "../types/trip";
import type { Visit } from "../types/visit";
import { useTripVisits } from "../hooks/useTripVisits";
import { formatVisitDateShort } from "../utils/formatVisitDate";
import { isPlannedVisit } from "../utils/plannedVisit";
import { formatNights, stayNights } from "../utils/stayNights";
import buttons from "../styles/buttons.module.css";
import styles from "./TripDetail.module.css";

const NO_VISITS: Visit[] = [];
const COUNTRY_NAMES = new Intl.DisplayNames(["es"], { type: "region" });
const MONTH_FORMAT = new Intl.DateTimeFormat("es-ES", { month: "short" });

interface TripDetailProps {
	trip: Trip;
	placesById: ReadonlyMap<number, Place>;
	onBack: () => void;
	onOpenVisit: (placeId: number, visitId: number) => void;
	onAddVisit: () => void;
}

// Sello de fecha de la fila: "12 / AGO" con día exacto; si no, "ago 2024" o "2024"
function DateStamp({ visit }: { visit: Visit }): JSX.Element {
	if (visit.datePrecision !== "DAY") {
		return (
			<span className={styles.stamp}>
				<span className={styles.stampMonth}>
					{formatVisitDateShort(visit.visitDate, visit.datePrecision)}
				</span>
			</span>
		);
	}
	const [year, month, day] = visit.visitDate.split("-").map(Number);
	return (
		<span className={styles.stamp}>
			<span className={styles.stampDay}>{day}</span>
			<span className={styles.stampMonth}>
				{MONTH_FORMAT.format(new Date(year, month - 1, day)).replace(".", "")}
			</span>
		</span>
	);
}

// Veces que aparece cada lugar en el viaje: volver a un sitio es otra visita, el "×2" se cuenta
function countVisitsByPlace(visits: Visit[]): Map<number, number> {
	const counts = new Map<number, number>();
	for (const visit of visits) {
		counts.set(visit.placeId, (counts.get(visit.placeId) ?? 0) + 1);
	}
	return counts;
}

// Ficha de un viaje: su itinerario en orden cronológico y el alta de visitas dentro de él
function TripDetail({
	trip,
	placesById,
	onBack,
	onOpenVisit,
	onAddVisit,
}: TripDetailProps): JSX.Element {
	const { data: visits = NO_VISITS, isPending, isError, error } = useTripVisits(trip.id);
	const visitsByPlace = countVisitsByPlace(visits);

	return (
		<>
			<button type="button" className={`${buttons.link} ${styles.back}`} onClick={onBack}>
				← Viajes
			</button>

			{trip.notes && <p className={styles.notes}>{trip.notes}</p>}

			<div className={styles.sectionHeader}>
				<h3 className={styles.sectionTitle}>Itinerario</h3>
				{visits.length > 0 && <span className={styles.count}>{visits.length}</span>}
			</div>

			{isPending ? (
				<p className={styles.message}>Cargando visitas…</p>
			) : isError ? (
				<p className={styles.message}>{error.message}</p>
			) : visits.length === 0 ? (
				<p className={styles.message}>Este viaje aún no tiene visitas.</p>
			) : (
				<ol className={styles.itinerary}>
					{visits.map((visit) => {
						const place = placesById.get(visit.placeId);
						const timesInTrip = visitsByPlace.get(visit.placeId) ?? 1;
						const where = place
							? (place.city ?? COUNTRY_NAMES.of(place.countryCode) ?? place.countryCode)
							: null;
						const details = [
							where,
							visit.endDate ? formatNights(stayNights(visit.visitDate, visit.endDate)) : null,
						].filter((detail) => detail !== null);
						return (
							<li key={visit.id}>
								<button
									type="button"
									className={styles.stop}
									onClick={() => onOpenVisit(visit.placeId, visit.id)}
								>
									<DateStamp visit={visit} />
									<span className={styles.stopBody}>
										<span className={styles.stopName}>
											{place?.name ?? "Lugar"}
											{timesInTrip > 1 && (
												<span
													className={styles.times}
													title={`${timesInTrip} visitas a este lugar en el viaje`}
												>
													×{timesInTrip}
												</span>
											)}
										</span>
										<span className={styles.stopMeta}>
											{details.join(" · ")}
											{isPlannedVisit(visit) && <span className={styles.planned}>Prevista</span>}
										</span>
									</span>
									{visit.coverThumbnailUrl && (
										<img
											src={visit.coverThumbnailUrl}
											alt=""
											loading="lazy"
											className={styles.thumb}
										/>
									)}
								</button>
							</li>
						);
					})}
				</ol>
			)}

			<button type="button" className={styles.addVisit} onClick={onAddVisit}>
				+ Añadir visita a este viaje
			</button>
		</>
	);
}

export default TripDetail;
