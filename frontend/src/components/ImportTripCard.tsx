import type { JSX } from "react";
import type {
	DestinationProblem,
	DestinationRow,
	TripImportDraft,
	TripRow,
} from "../hooks/useTripImportDraft";
import type { Coordinates } from "../types/geo";
import { formatDateRange } from "../utils/formatDateRange";
import { formatVisitDate } from "../utils/formatVisitDate";
import styles from "./TripImportReview.module.css";

const PROBLEM_MESSAGES: Record<DestinationProblem, string> = {
	missingName: "Ponle nombre al lugar",
	missingCountry: "Falta el código de país (dos letras, p. ej. ES)",
};

interface ImportTripCardProps {
	trip: TripRow;
	draft: TripImportDraft;
	onShowOnMap: (point: Coordinates) => void;
}

// Un viaje detectado: casilla, nombre editable y sus destinos
function ImportTripCard({ trip, draft, onShowOnMap }: ImportTripCardProps): JSX.Element {
	const nameId = `trip-name-${trip.key}`;

	return (
		<article className={styles.card} data-included={trip.included}>
			<label className={styles.tripHeader}>
				<input type="checkbox" checked={trip.included} onChange={() => draft.toggle(trip.key)} />
				<span className={styles.dates}>{formatDateRange(trip.startDate, trip.endDate)}</span>
				{trip.alreadyImported && <span className={styles.stamp}>Ya importado</span>}
			</label>

			{trip.included && (
				<>
					<label className={styles.visuallyHidden} htmlFor={nameId}>
						Nombre del viaje
					</label>
					<input
						id={nameId}
						className={styles.tripName}
						value={trip.name}
						placeholder="Nombre del viaje"
						onChange={(event) => draft.renameTrip(trip.key, event.target.value)}
						aria-invalid={trip.problem !== null}
					/>
					{trip.problem && <p className={styles.problem}>{trip.problem}</p>}

					<ul className={styles.destinations}>
						{trip.destinations.map((row) => (
							<DestinationItem key={row.key} row={row} draft={draft} onShowOnMap={onShowOnMap} />
						))}
					</ul>
				</>
			)}
		</article>
	);
}

interface DestinationItemProps {
	row: DestinationRow;
	draft: TripImportDraft;
	onShowOnMap: (point: Coordinates) => void;
}

function DestinationItem({ row, draft, onShowOnMap }: DestinationItemProps): JSX.Element {
	return (
		<li className={styles.destination} data-included={row.included}>
			<input
				type="checkbox"
				className={styles.destinationCheck}
				checked={row.included}
				onChange={() => draft.toggle(row.key)}
				aria-label={`Incluir ${row.name || "destino"} (${formatVisitDate(row.visitDate, "DAY")})`}
			/>

			<div className={styles.destinationBody}>
				{row.isGeocoding ? (
					<span className={styles.pending}>Buscando nombre...</span>
				) : row.usesExisting && row.match ? (
					<span className={styles.existing}>
						Se suma a <strong>{row.match.name}</strong>
					</span>
				) : (
					<div className={styles.newPlace}>
						<input
							className={styles.placeName}
							value={row.name}
							placeholder="Nombre del lugar"
							aria-label="Nombre del lugar"
							onChange={(event) => draft.renamePlace(row.placeKey, event.target.value)}
							disabled={!row.included}
							aria-invalid={row.included && row.problem === "missingName"}
						/>
						<input
							className={styles.country}
							value={row.countryCode}
							placeholder="País"
							maxLength={2}
							aria-label="Código de país"
							onChange={(event) => draft.setCountry(row.placeKey, event.target.value.toUpperCase())}
							disabled={!row.included}
							aria-invalid={row.included && row.problem === "missingCountry"}
						/>
					</div>
				)}

				<div className={styles.meta}>
					<span>{formatVisitDate(row.visitDate, "DAY")}</span>
					<button
						type="button"
						className={styles.metaButton}
						onClick={() => onShowOnMap(row.point)}
					>
						Ver en el mapa
					</button>
					{row.match && (
						<button
							type="button"
							className={styles.metaButton}
							onClick={() => draft.toggleCreateNew(row.placeKey)}
						>
							{row.usesExisting ? "Crear lugar nuevo" : `Sumar a ${row.match.name}`}
						</button>
					)}
				</div>
				{row.included && row.problem && (
					<p className={styles.problem}>{PROBLEM_MESSAGES[row.problem]}</p>
				)}
			</div>
		</li>
	);
}

export default ImportTripCard;
