import { useState } from "react";
import type { FormEvent, JSX } from "react";
import { useCreatePlace } from "../hooks/useCreatePlace";
import type { PlaceRequest } from "../types/place";
import SidePanel from "./SidePanel";
import styles from "./PlaceForm.module.css";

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

interface PlaceFormProps {
	latitude: number;
	longitude: number;
	onCancel: () => void;
	onCreated: (placeId: number) => void;
}

function emptyToNull(value: string): string | null {
	const trimmed = value.trim();
	return trimmed === "" ? null : trimmed;
}

function PlaceForm({ latitude, longitude, onCancel, onCreated }: PlaceFormProps): JSX.Element {
	const [values, setValues] = useState<PlaceFormValues>(EMPTY_VALUES);
	const createPlaceMutation = useCreatePlace();

	function updateField<K extends keyof PlaceFormValues>(field: K, value: PlaceFormValues[K]): void {
		setValues((current) => ({ ...current, [field]: value }));
	}

	function handleSubmit(event: FormEvent<HTMLFormElement>): void {
		event.preventDefault();
		const request: PlaceRequest = {
			name: values.name.trim(),
			city: emptyToNull(values.city),
			countryCode: values.countryCode.trim().toUpperCase(),
			latitude,
			longitude,
			favorite: values.favorite,
			wishlist: values.wishlist,
			notes: emptyToNull(values.notes),
		};
		createPlaceMutation.mutate(request, {
			onSuccess: (place) => onCreated(place.id),
		});
	}

	const coordinates = `${latitude.toFixed(COORDINATE_DECIMALS)}, ${longitude.toFixed(COORDINATE_DECIMALS)}`;

	return (
		<SidePanel title="Nuevo lugar" subtitle={coordinates} onClose={onCancel}>
			<form className={styles.form} onSubmit={handleSubmit}>
				<label className={styles.field}>
					Nombre
					<input
						type="text"
						required
						value={values.name}
						onChange={(event) => updateField("name", event.target.value)}
					/>
				</label>

				<label className={styles.field}>
					Ciudad
					<input
						type="text"
						value={values.city}
						onChange={(event) => updateField("city", event.target.value)}
					/>
				</label>

				<label className={styles.field}>
					País (código ISO, p. ej. ES)
					<input
						type="text"
						required
						maxLength={2}
						pattern="[A-Za-z]{2}"
						value={values.countryCode}
						onChange={(event) => updateField("countryCode", event.target.value)}
					/>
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

				{createPlaceMutation.error && (
					<p className={styles.error}>{createPlaceMutation.error.message}</p>
				)}

				<div className={styles.actions}>
					<button type="button" onClick={onCancel}>
						Cancelar
					</button>
					<button type="submit" disabled={createPlaceMutation.isPending}>
						{createPlaceMutation.isPending ? "Guardando…" : "Guardar"}
					</button>
				</div>
			</form>
		</SidePanel>
	);
}

export default PlaceForm;
