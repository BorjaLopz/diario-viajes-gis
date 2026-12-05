import { useState } from "react";
import type { FormEvent, JSX } from "react";
import { getFieldErrors } from "../api/client";
import { useReverseGeocode } from "../hooks/useReverseGeocode";
import type { Place, PlaceRequest } from "../types/place";
import SidePanel from "./SidePanel";
import styles from "../styles/form.module.css";
import placeStyles from "./PlaceForm.module.css";
import { useSavePlace } from "../hooks/useSavePlace";
import buttons from "../styles/buttons.module.css";

const COORDINATE_DECIMALS = 5;
const COUNTRY_NAMES = new Intl.DisplayNames(["es"], { type: "region" });

// Intl.DisplayNames lanza RangeError con códigos mal formados (p. ej. mientras se escribe "E")
function countryName(code: string): string {
	return /^[A-Za-z]{2}$/.test(code) ? (COUNTRY_NAMES.of(code.toUpperCase()) ?? code) : code;
}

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

	// Ciudad y país van resumidos en una tarjeta; los campos solo se abren con "Cambiar",
	// si el backend los marca con error o si la geocodificación no ha sabido el país (es obligatorio)
	const [isEditingLocation, setIsEditingLocation] = useState(false);
	const showLocationFields =
		isEditingLocation ||
		Boolean(fieldErrors.city || fieldErrors.countryCode) ||
		(!reverseGeocodeQuery.isFetching && countryCode === "");
	// Las notas se pliegan en el alta para que el formulario quepa sin scroll
	const [showNotes, setShowNotes] = useState(values.notes !== "");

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
						placeholder="¿Cómo lo recordarás?"
						aria-invalid={Boolean(fieldErrors.name)}
						value={values.name}
						onChange={(event) => updateField("name", event.target.value)}
					/>
					{fieldErrors.name && <span className={styles.fieldError}>{fieldErrors.name}</span>}
				</label>

				{showLocationFields ? (
					<div className={styles.row}>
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
							País (código, p. ej. ES)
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
					</div>
				) : (
					<div className={placeStyles.location}>
						<span>
							<span className={placeStyles.city}>
								{reverseGeocodeQuery.isFetching ? "Detectando…" : city || "Sin ciudad"}
							</span>
							<span className={placeStyles.country}>{countryName(countryCode)}</span>
						</span>
						<button
							type="button"
							className={buttons.link}
							onClick={() => setIsEditingLocation(true)}
						>
							Cambiar
						</button>
					</div>
				)}

				<div className={placeStyles.toggles}>
					<button
						type="button"
						className={placeStyles.toggle}
						aria-pressed={values.favorite}
						onClick={() => updateField("favorite", !values.favorite)}
					>
						<span aria-hidden="true">★</span> Favorito
					</button>
					<button
						type="button"
						className={placeStyles.toggle}
						aria-pressed={values.wishlist}
						onClick={() => updateField("wishlist", !values.wishlist)}
					>
						<span aria-hidden="true">◇</span> Quiero ir
					</button>
				</div>

				{showNotes ? (
					<label className={styles.field}>
						Notas
						<textarea
							rows={3}
							autoFocus={values.notes === ""}
							value={values.notes}
							onChange={(event) => updateField("notes", event.target.value)}
						/>
					</label>
				) : (
					<button
						type="button"
						className={`${buttons.link} ${placeStyles.addNotes}`}
						onClick={() => setShowNotes(true)}
					>
						+ Añadir notas
					</button>
				)}

				{savePlaceMutation.error && (
					<p className={styles.error}>
						{hasFieldErrors ? "Revisa los campos marcados." : savePlaceMutation.error.message}
					</p>
				)}

				{/* Cancelar es la X del panel: una sola acción a todo el ancho, al alcance del pulgar */}
				<button type="submit" className={placeStyles.submit} disabled={savePlaceMutation.isPending}>
					{savePlaceMutation.isPending ? "Guardando…" : place ? "Guardar cambios" : "Guardar lugar"}
				</button>
			</form>
		</SidePanel>
	);
}

export default PlaceForm;
