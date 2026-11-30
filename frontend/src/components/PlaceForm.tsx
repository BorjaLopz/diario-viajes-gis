import { useState } from "react";
import type { FormEvent, JSX } from "react";
import { getFieldErrors } from "../api/client";
import { useReverseGeocode } from "../hooks/useReverseGeocode";
import type { Place, PlaceRequest } from "../types/place";
import SidePanel from "./SidePanel";
import styles from "../styles/form.module.css";
import { useSavePlace } from "../hooks/useSavePlace";

const COORDINATE_DECIMALS = 5;

interface PlaceFormValues {
	name: string;
	city: string;
	countryCode: string;
	favorite: boolean;
	wishlist: boolean;
	notes: string;
}

const EMPTY_VALUES: PlaceFormValues = {
	name: "",
	city: "",
	countryCode: "",
	favorite: false,
	wishlist: false,
	notes: "",
};

function toFormValues(place: Place): PlaceFormValues {
	return {
		name: place.name,
		city: place.city ?? "",
		countryCode: place.countryCode,
		favorite: place.favorite,
		wishlist: place.wishlist,
		notes: place.notes ?? "",
	};
}

function emptyToNull(value: string): string | null {
	const trimmed = value.trim();
	return trimmed === "" ? null : trimmed;
}

// Campos que se autorrellenan con la geocodificación inversa
type AutofillField = "city" | "countryCode";
type EditedFields = Record<AutofillField, boolean>;

interface PlaceFormProps {
	// null para dar de alta un lugar nuevo
	place: Place | null;
	latitude: number;
	longitude: number;
	onCancel: () => void;
	onSaved: (placeId: number) => void;
}

function PlaceForm({ place, latitude, longitude, onCancel, onSaved }: PlaceFormProps): JSX.Element {
	const [values, setValues] = useState<PlaceFormValues>(() =>
		place ? toFormValues(place) : EMPTY_VALUES,
	);
	// En la edición mandan los valores guardados; en el alta, la sugerencia hasta que el usuario escriba
	const [editedFields, setEditedFields] = useState<EditedFields>(() => ({
		city: place !== null,
		countryCode: place !== null,
	}));
	const reverseGeocodeQuery = useReverseGeocode(place ? null : { latitude, longitude });
	const suggestion = reverseGeocodeQuery.data;
	const city = editedFields.city ? values.city : (suggestion?.city ?? "");
	const countryCode = editedFields.countryCode
		? values.countryCode
		: (suggestion?.countryCode ?? "");
	const autofillPlaceholder = reverseGeocodeQuery.isFetching ? "Detectando…" : undefined;

	const savePlaceMutation = useSavePlace(place?.id ?? null);
	const fieldErrors = getFieldErrors(savePlaceMutation.error);
	const hasFieldErrors = Object.keys(fieldErrors).length > 0;

	function updateField<K extends keyof PlaceFormValues>(field: K, value: PlaceFormValues[K]): void {
		setValues((current) => ({ ...current, [field]: value }));
	}

	function updateAutofillField(field: AutofillField, value: string): void {
		updateField(field, value);
		setEditedFields((current) => ({ ...current, [field]: true }));
	}

	function handleSubmit(event: FormEvent<HTMLFormElement>): void {
		event.preventDefault();
		const request: PlaceRequest = {
			name: values.name.trim(),
			city: emptyToNull(city),
			countryCode: countryCode.trim().toUpperCase(),
			latitude,
			longitude,
			favorite: values.favorite,
			wishlist: values.wishlist,
			notes: emptyToNull(values.notes),
		};
		savePlaceMutation.mutate(request, {
			onSuccess: (savedPlace) => onSaved(savedPlace.id),
		});
	}

	const coordinates = `${latitude.toFixed(COORDINATE_DECIMALS)}, ${longitude.toFixed(COORDINATE_DECIMALS)}`;

	return (
		<SidePanel
			title={place ? "Editar lugar" : "Nuevo lugar"}
			subtitle={coordinates}
			onClose={onCancel}
		>
			<form className={styles.form} onSubmit={handleSubmit}>
				<label className={styles.field}>
					Nombre
					<input
						type="text"
						required
						aria-invalid={Boolean(fieldErrors.name)}
						value={values.name}
						onChange={(event) => updateField("name", event.target.value)}
					/>
					{fieldErrors.name && <span className={styles.fieldError}>{fieldErrors.name}</span>}
				</label>

				<label className={styles.field}>
					Ciudad
					<input
						type="text"
						value={city}
						placeholder={autofillPlaceholder}
						onChange={(event) => updateAutofillField("city", event.target.value)}
					/>
				</label>

				<label className={styles.field}>
					País (código ISO, p. ej. ES)
					<input
						type="text"
						required
						maxLength={2}
						pattern="[A-Za-z]{2}"
						aria-invalid={Boolean(fieldErrors.countryCode)}
						value={countryCode}
						placeholder={autofillPlaceholder}
						onChange={(event) => updateAutofillField("countryCode", event.target.value)}
					/>
					{fieldErrors.countryCode && (
						<span className={styles.fieldError}>{fieldErrors.countryCode}</span>
					)}
				</label>

				<label className={styles.checkbox}>
					<input
						type="checkbox"
						checked={values.favorite}
						onChange={(event) => updateField("favorite", event.target.checked)}
					/>
					Favorito
				</label>

				<label className={styles.checkbox}>
					<input
						type="checkbox"
						checked={values.wishlist}
						onChange={(event) => updateField("wishlist", event.target.checked)}
					/>
					Wishlist
				</label>

				<label className={styles.field}>
					Notas
					<textarea
						rows={4}
						value={values.notes}
						onChange={(event) => updateField("notes", event.target.value)}
					/>
				</label>

				{savePlaceMutation.error && (
					<p className={styles.error}>
						{hasFieldErrors ? "Revisa los campos marcados." : savePlaceMutation.error.message}
					</p>
				)}

				<div className={styles.actions}>
					<button type="button" onClick={onCancel}>
						Cancelar
					</button>
					<button type="submit" disabled={savePlaceMutation.isPending}>
						{savePlaceMutation.isPending ? "Guardando…" : "Guardar"}
					</button>
				</div>
			</form>
		</SidePanel>
	);
}

export default PlaceForm;
