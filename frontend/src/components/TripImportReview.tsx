import type { JSX } from "react";
import type { TimelineImport } from "../timeline/googleTimeline";
import { useImportTrips } from "../hooks/useImportTrips";
import { useTripImportDraft } from "../hooks/useTripImportDraft";
import type { Coordinates } from "../types/geo";
import type { Place } from "../types/place";
import type { Trip, TripImportResponse } from "../types/trip";
import ImportTripCard from "./ImportTripCard";
import styles from "./TripImportReview.module.css";

interface TripImportReviewProps {
	data: TimelineImport;
	places: Place[];
	existingTrips: Trip[];
	onShowOnMap: (point: Coordinates) => void;
	onImported: (result: TripImportResponse) => void;
}

// Lista de viajes detectados para revisar antes de importar
function TripImportReview({
	data,
	places,
	existingTrips,
	onShowOnMap,
	onImported,
}: TripImportReviewProps): JSX.Element {
	const draft = useTripImportDraft(data, places, existingTrips);
	const importMutation = useImportTrips();
	const isGeocoding = draft.geocodedCount < draft.placeCount;

	const canImport =
		!isGeocoding &&
		draft.selectedTripCount > 0 &&
		draft.problemCount === 0 &&
		!importMutation.isPending;

	const handleImport = (): void => {
		importMutation.mutate(draft.buildRequest(), { onSuccess: onImported });
	};

	let status: string;
	if (isGeocoding) {
		status = `Buscando nombres de los destinos... ${draft.geocodedCount} de ${draft.placeCount}`;
	} else if (draft.problemCount > 0) {
		status = `Revisa ${draft.problemCount} ${draft.problemCount === 1 ? "aviso" : "avisos"} antes de importar`;
	} else {
		status = `${draft.selectedTripCount} de ${draft.trips.length} viajes marcados`;
	}

	return (
		<div className={styles.review}>
			<p className={styles.intro}>
				Google ha detectado {draft.trips.length} viajes. Desmarca lo que no quieras guardar y
				corrige los nombres si hace falta.
			</p>

			<ol className={styles.trips}>
				{draft.trips.map((trip) => (
					<li key={trip.key}>
						<ImportTripCard trip={trip} draft={draft} onShowOnMap={onShowOnMap} />
					</li>
				))}
			</ol>

			{/* Pie fijo: el botón queda a mano aunque la lista sea larga */}
			<div className={styles.footer}>
				{importMutation.error && (
					<p className={styles.error} role="alert">
						{importMutation.error.message}
					</p>
				)}
				<p className={styles.status} aria-live="polite">
					{status}
				</p>
				<button
					type="button"
					className={styles.importButton}
					onClick={handleImport}
					disabled={!canImport}
				>
					{importMutation.isPending
						? "Importando..."
						: `Importar ${draft.selectedTripCount} ${draft.selectedTripCount === 1 ? "viaje" : "viajes"}`}
				</button>
			</div>
		</div>
	);
}

export default TripImportReview;
