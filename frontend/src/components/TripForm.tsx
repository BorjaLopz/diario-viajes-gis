import { useState } from "react";
import type { FormEvent, JSX } from "react";
import { getFieldErrors } from "../api/client";
import { useDeleteTrip } from "../hooks/useDeleteTrip";
import { useSaveTrip } from "../hooks/useSaveTrip";
import { MARKER_COLORS, MARKER_SHAPE_LABELS, MARKER_SHAPES, nthMarkerStyle } from "../map/markers";
import type { MarkerShape, Trip } from "../types/trip";
import MarkerIcon from "./MarkerIcon";
import buttons from "../styles/buttons.module.css";
import form from "../styles/form.module.css";
import styles from "./TripForm.module.css";

interface TripFormValues {
	name: string;
	startDate: string;
	endDate: string;
	notes: string;
	color: string;
	markerShape: MarkerShape;
}

interface TripFormProps {
	// null para crear un viaje nuevo
	trip: Trip | null;
	// Cuántos viajes hay: el nuevo estrena el siguiente estilo de chincheta, como en la importación
	tripCount: number;
	onDone: () => void;
}

function initialValues(trip: Trip | null, tripCount: number): TripFormValues {
	if (trip) {
		return {
			name: trip.name,
			startDate: trip.startDate,
			endDate: trip.endDate,
			notes: trip.notes ?? "",
			color: trip.color,
			markerShape: trip.markerShape,
		};
	}
	return { name: "", startDate: "", endDate: "", notes: "", ...nthMarkerStyle(tripCount) };
}

// Alta y edición de un viaje: nombre, fechas, notas y estilo de su chincheta (con vista previa)
function TripForm({ trip, tripCount, onDone }: TripFormProps): JSX.Element {
	const [values, setValues] = useState<TripFormValues>(() => initialValues(trip, tripCount));
	const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
	const saveMutation = useSaveTrip(trip?.id ?? null);
	const deleteMutation = useDeleteTrip();
	const fieldErrors = getFieldErrors(saveMutation.error);
	const hasFieldErrors = Object.keys(fieldErrors).length > 0;

	function updateField<K extends keyof TripFormValues>(field: K, value: TripFormValues[K]): void {
		setValues((current) => ({ ...current, [field]: value }));
	}

	function handleSubmit(event: FormEvent<HTMLFormElement>): void {
		event.preventDefault();
		const notes = values.notes.trim();
		saveMutation.mutate(
			{ ...values, name: values.name.trim(), notes: notes === "" ? null : notes },
			{ onSuccess: onDone },
		);
	}

	// Sin onSuccess: tras el refetch el viaje sale de la lista, TripsPanel vuelve solo a ella
	// y este formulario se desmonta (los callbacks de mutate no llegarían a ejecutarse)
	const handleDelete = (): void => {
		if (trip) {
			deleteMutation.mutate(trip.id);
		}
	};

	const isPaletteColor = (MARKER_COLORS as readonly string[]).includes(values.color);

	return (
		<form className={form.form} onSubmit={handleSubmit}>
			<div className={styles.preview} aria-hidden="true">
				<MarkerIcon color={values.color} shape={values.markerShape} size={56} />
			</div>

			<label className={form.field}>
				Nombre
				<input
					type="text"
					required
					value={values.name}
					onChange={(event) => updateField("name", event.target.value)}
					aria-invalid={Boolean(fieldErrors.name)}
				/>
				{fieldErrors.name && <span className={form.fieldError}>{fieldErrors.name}</span>}
			</label>

			<div className={form.row}>
				<label className={form.field}>
					Desde
					<input
						type="date"
						required
						value={values.startDate}
						onChange={(event) => updateField("startDate", event.target.value)}
						aria-invalid={Boolean(fieldErrors.startDate)}
					/>
					{fieldErrors.startDate && (
						<span className={form.fieldError}>{fieldErrors.startDate}</span>
					)}
				</label>
				<label className={form.field}>
					Hasta
					<input
						type="date"
						required
						min={values.startDate || undefined}
						value={values.endDate}
						onChange={(event) => updateField("endDate", event.target.value)}
						aria-invalid={Boolean(fieldErrors.endDate)}
					/>
					{fieldErrors.endDate && <span className={form.fieldError}>{fieldErrors.endDate}</span>}
				</label>
			</div>

			<fieldset className={styles.group}>
				<legend className={styles.legend}>Color</legend>
				<div className={styles.swatches}>
					{MARKER_COLORS.map((color) => (
						<label key={color} className={styles.swatch} style={{ background: color }}>
							<input
								type="radio"
								name="color"
								value={color}
								checked={values.color === color}
								onChange={() => updateField("color", color)}
								aria-label={color}
							/>
						</label>
					))}
					{/* Cualquier otro color con el selector nativo */}
					<label className={styles.customColor} data-checked={!isPaletteColor} title="Otro color">
						<input
							type="color"
							value={values.color}
							onChange={(event) => updateField("color", event.target.value)}
							aria-label="Otro color"
						/>
					</label>
				</div>
				{fieldErrors.color && <span className={form.fieldError}>{fieldErrors.color}</span>}
			</fieldset>

			<fieldset className={styles.group}>
				<legend className={styles.legend}>Forma</legend>
				<div className={styles.shapes}>
					{MARKER_SHAPES.map((shape) => (
						<label key={shape} className={styles.shape} title={MARKER_SHAPE_LABELS[shape]}>
							<input
								type="radio"
								name="markerShape"
								value={shape}
								checked={values.markerShape === shape}
								onChange={() => updateField("markerShape", shape)}
								aria-label={MARKER_SHAPE_LABELS[shape]}
							/>
							<MarkerIcon color={values.color} shape={shape} size={30} />
						</label>
					))}
				</div>
			</fieldset>

			<label className={form.field}>
				Notas
				<textarea
					rows={3}
					value={values.notes}
					onChange={(event) => updateField("notes", event.target.value)}
				/>
			</label>

			{saveMutation.error && !hasFieldErrors && (
				<p className={form.error} role="alert">
					{saveMutation.error.message}
				</p>
			)}

			<div className={form.actions}>
				<button type="button" onClick={onDone}>
					Cancelar
				</button>
				<button type="submit" disabled={saveMutation.isPending}>
					{saveMutation.isPending ? "Guardando..." : trip ? "Guardar" : "Crear viaje"}
				</button>
			</div>

			{trip && (
				<div className={styles.danger}>
					{isConfirmingDelete ? (
						<>
							<span>¿Borrar el viaje? Sus visitas y lugares se conservan.</span>
							<button
								type="button"
								className={buttons.danger}
								onClick={handleDelete}
								disabled={deleteMutation.isPending}
							>
								{deleteMutation.isPending ? "Borrando..." : "Sí, borrar"}
							</button>
							<button
								type="button"
								className={buttons.link}
								onClick={() => setIsConfirmingDelete(false)}
							>
								No
							</button>
						</>
					) : (
						<button
							type="button"
							className={buttons.danger}
							onClick={() => setIsConfirmingDelete(true)}
						>
							Borrar viaje
						</button>
					)}
					{deleteMutation.error && (
						<p className={form.error} role="alert">
							{deleteMutation.error.message}
						</p>
					)}
				</div>
			)}
		</form>
	);
}

export default TripForm;
