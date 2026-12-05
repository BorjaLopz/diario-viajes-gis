import { useState } from "react";
import type { FormEvent, JSX } from "react";
import { getFieldErrors } from "../api/client";
import { useSaveVisit } from "../hooks/useSaveVisit";
import { useTrips } from "../hooks/useTrips";
import type { Trip } from "../types/trip";
import type { DatePrecision, NewVisitDefaults, VisitRequest, Visit } from "../types/visit";
import { formatDateRange } from "../utils/formatDateRange";

import styles from "../styles/form.module.css";
import { inputToIsoDate, isoDateToInput, MIN_VISIT_DATE } from "../utils/visitDateInput";

const PRECISIONS: DatePrecision[] = ["DAY", "MONTH", "YEAR"];

const PRECISION_LABELS: Record<DatePrecision, string> = {
	DAY: "Día exacto",
	MONTH: "Solo mes y año",
	YEAR: "Solo año",
};

const DATE_INPUT_TYPES: Record<DatePrecision, string> = {
	DAY: "date",
	MONTH: "month",
	YEAR: "number",
};

const RATINGS = [1, 2, 3, 4, 5];

const NO_TRIPS: Trip[] = [];

// Valor del select de viaje para "ninguno"
const NO_TRIP = "";

interface VisitFormProps {
	placeId: number;
	visit: Visit | null;
	// Recibe la visita guardada: tras un alta, la ficha la abre para añadir fotos sin más pasos
	onSaved: (visit: Visit) => void;
	onCancel: () => void;
	// Alta con fecha (y quizá viaje) ya rellenos: desde "Ubicarme" (hoy) o desde la ficha de un viaje
	defaults?: NewVisitDefaults;
}

function initialDateValue(visit: Visit | null, defaults: NewVisitDefaults | undefined): string {
	if (visit) {
		return isoDateToInput(visit.visitDate, visit.datePrecision);
	}
	return defaults ? isoDateToInput(defaults.date, "DAY") : "";
}

function initialTripId(visit: Visit | null, defaults: NewVisitDefaults | undefined): string | null {
	if (visit) {
		return String(visit.tripId ?? NO_TRIP);
	}
	return defaults?.tripId != null ? String(defaults.tripId) : null;
}

// Viaje cuyas fechas incluyen el día de la visita (solo con día exacto: un mes puede tocar varios)
function findTripForDate(trips: Trip[], isoDate: string): Trip | null {
	return trips.find((trip) => trip.startDate <= isoDate && isoDate <= trip.endDate) ?? null;
}

function VisitForm({ placeId, onSaved, onCancel, visit, defaults }: VisitFormProps): JSX.Element {
	const [precision, setPrecision] = useState<DatePrecision>(visit?.datePrecision ?? "DAY");
	const [dateValue, setDateValue] = useState(() => initialDateValue(visit, defaults));
	const [endDateValue, setEndDateValue] = useState(visit?.endDate ?? "");
	const [rating, setRating] = useState(visit?.rating?.toString() ?? "");
	const [notes, setNotes] = useState(visit?.notes ?? "");
	// null = el usuario no ha tocado el viaje: se sugiere el que encaja con la fecha (solo en el alta)
	const [chosenTripId, setChosenTripId] = useState<string | null>(() =>
		initialTripId(visit, defaults),
	);
	const { data: trips = NO_TRIPS } = useTrips();
	const saveVisitMutation = useSaveVisit(placeId, visit?.id ?? null);
	const fieldErrors = getFieldErrors(saveVisitMutation.error);
	const hasFieldErrors = Object.keys(fieldErrors).length > 0;

	const isExactDate = precision === "DAY";
	// Valor sugerido derivado, no sincronizado con un efecto: cambia con la fecha hasta que se elige uno
	const suggestedTrip = isExactDate && dateValue !== "" ? findTripForDate(trips, dateValue) : null;
	const tripValue = chosenTripId ?? String(suggestedTrip?.id ?? NO_TRIP);

	function handlePrecisionChange(newPrecision: DatePrecision): void {
		if (dateValue !== "") {
			setDateValue(isoDateToInput(inputToIsoDate(dateValue, precision), newPrecision));
		}
		setPrecision(newPrecision);
	}

	function handleSubmit(event: FormEvent<HTMLFormElement>): void {
		event.preventDefault();
		const trimmedNotes = notes.trim();
		const request: VisitRequest = {
			visitDate: inputToIsoDate(dateValue, precision),
			// Con mes o año no hay estancia: el campo ni se muestra
			endDate: isExactDate && endDateValue !== "" ? endDateValue : null,
			datePrecision: precision,
			rating: rating === "" ? null : Number(rating),
			notes: trimmedNotes === "" ? null : trimmedNotes,
			tripId: tripValue === NO_TRIP ? null : Number(tripValue),
		};
		saveVisitMutation.mutate(request, { onSuccess: onSaved });
	}

	return (
		<form className={styles.form} onSubmit={handleSubmit}>
			<label className={styles.field}>
				¿Qué recuerdas de la fecha?
				<select
					value={precision}
					onChange={(event) => handlePrecisionChange(event.target.value as DatePrecision)}
				>
					{PRECISIONS.map((option) => (
						<option key={option} value={option}>
							{PRECISION_LABELS[option]}
						</option>
					))}
				</select>
			</label>

			<div className={styles.row}>
				<label className={styles.field}>
					{isExactDate ? "Desde" : "Fecha"}
					<input
						key={precision}
						type={DATE_INPUT_TYPES[precision]}
						required
						min={isoDateToInput(MIN_VISIT_DATE, precision)}
						value={dateValue}
						onChange={(event) => setDateValue(event.target.value)}
						aria-invalid={Boolean(fieldErrors.visitDate)}
					/>
					{fieldErrors.visitDate && (
						<span className={styles.fieldError}>{fieldErrors.visitDate}</span>
					)}
				</label>

				{/* Estancia de varios días: sin ella, la visita es de un solo día */}
				{isExactDate && (
					<label className={styles.field}>
						Hasta (opcional)
						<input
							type="date"
							min={dateValue || undefined}
							value={endDateValue}
							onChange={(event) => setEndDateValue(event.target.value)}
							aria-invalid={Boolean(fieldErrors.endDate)}
						/>
						{fieldErrors.endDate && (
							<span className={styles.fieldError}>{fieldErrors.endDate}</span>
						)}
					</label>
				)}
			</div>

			{trips.length > 0 && (
				<label className={styles.field}>
					Viaje
					<select
						value={tripValue}
						onChange={(event) => setChosenTripId(event.target.value)}
						aria-invalid={Boolean(fieldErrors.tripId)}
					>
						<option value={NO_TRIP}>Sin viaje</option>
						{trips.map((trip) => (
							<option key={trip.id} value={trip.id}>
								{trip.name} · {formatDateRange(trip.startDate, trip.endDate)}
							</option>
						))}
					</select>
					{fieldErrors.tripId ? (
						<span className={styles.fieldError}>{fieldErrors.tripId}</span>
					) : (
						chosenTripId === null &&
						suggestedTrip && (
							<span className={styles.fieldHint}>Sugerido: la fecha cae dentro de este viaje</span>
						)
					)}
				</label>
			)}

			<label className={styles.field}>
				Valoración
				<select value={rating} onChange={(event) => setRating(event.target.value)}>
					<option value="">Sin valorar</option>
					{RATINGS.map((value) => (
						<option key={value} value={value}>
							{"★".repeat(value)}
						</option>
					))}
				</select>
			</label>

			<label className={styles.field}>
				Notas
				<textarea rows={3} value={notes} onChange={(event) => setNotes(event.target.value)} />
			</label>

			{saveVisitMutation.error && !hasFieldErrors && (
				<p className={styles.error}>{saveVisitMutation.error.message}</p>
			)}

			<div className={styles.actions}>
				<button type="button" onClick={onCancel}>
					Cancelar
				</button>
				<button type="submit" disabled={saveVisitMutation.isPending}>
					{saveVisitMutation.isPending
						? "Guardando…"
						: visit
							? "Guardar cambios"
							: "Guardar visita"}
				</button>
			</div>
		</form>
	);
}

export default VisitForm;
