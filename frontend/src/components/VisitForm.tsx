import { useState } from "react";
import type { FormEvent, JSX } from "react";
import { useSaveVisit } from "../hooks/useSaveVisit";
import type { DatePrecision, VisitRequest, Visit } from "../types/visit";

import styles from "../styles/form.module.css";
import {
	inputToIsoDate,
	isoDateToInput,
	MIN_VISIT_DATE,
	todayIsoDate,
} from "../utils/visitDateInput";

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

interface VisitFormProps {
	placeId: number;
	visit: Visit | null;
	// Recibe la visita guardada: tras un alta, la ficha la abre para añadir fotos sin más pasos
	onSaved: (visit: Visit) => void;
	onCancel: () => void;
	// Alta "en el sitio" (desde Ubicarme): la fecha viene rellena con hoy
	startWithToday?: boolean;
}

function initialDateValue(visit: Visit | null, startWithToday: boolean): string {
	if (visit) {
		return isoDateToInput(visit.visitDate, visit.datePrecision);
	}
	return startWithToday ? isoDateToInput(todayIsoDate(), "DAY") : "";
}

function VisitForm({
	placeId,
	onSaved,
	onCancel,
	visit,
	startWithToday = false,
}: VisitFormProps): JSX.Element {
	const [precision, setPrecision] = useState<DatePrecision>(visit?.datePrecision ?? "DAY");
	const [dateValue, setDateValue] = useState(() => initialDateValue(visit, startWithToday));
	const [rating, setRating] = useState(visit?.rating?.toString() ?? "");
	const [notes, setNotes] = useState(visit?.notes ?? "");
	const saveVisitMutation = useSaveVisit(placeId, visit?.id ?? null);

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
			datePrecision: precision,
			rating: rating === "" ? null : Number(rating),
			notes: trimmedNotes === "" ? null : trimmedNotes,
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

			<label className={styles.field}>
				Fecha
				<input
					key={precision}
					type={DATE_INPUT_TYPES[precision]}
					required
					min={isoDateToInput(MIN_VISIT_DATE, precision)}
					max={isoDateToInput(todayIsoDate(), precision)}
					value={dateValue}
					onChange={(event) => setDateValue(event.target.value)}
				/>
			</label>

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

			{saveVisitMutation.error && <p className={styles.error}>{saveVisitMutation.error.message}</p>}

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
