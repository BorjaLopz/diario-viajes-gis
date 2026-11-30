import { useState } from "react";
import type { JSX } from "react";
import type { Place } from "../types/place";
import SidePanel from "./SidePanel";
import VisitForm from "./VisitForm";
import VisitList from "./VisitList";
import styles from "./PlacePanel.module.css";
import buttons from "../styles/buttons.module.css";
import { ApiError } from "../api/client";
import { useDeletePlace } from "../hooks/useDeletePlace";

const COUNTRY_NAMES = new Intl.DisplayNames(["es"], { type: "region" });

function getDeleteErrorMessage(error: Error): string {
	if (error instanceof ApiError && error.status === 409) {
		return "Este lugar tiene visitas: bórralas antes de borrar el lugar.";
	}
	return error.message;
}

interface PlacePanelProps {
	place: Place;
	onClose: () => void;
	onEdit: () => void;
	onDeleted: () => void;
}

function PlacePanel({ place, onClose, onEdit, onDeleted }: PlacePanelProps): JSX.Element {
	const [isAddingVisit, setIsAddingVisit] = useState(false);
	const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
	const deleteMutation = useDeletePlace();

	const handleDelete = (): void => {
		deleteMutation.mutate(place.id, { onSuccess: onDeleted });
	};

	const cancelDelete = (): void => {
		setIsConfirmingDelete(false);
		deleteMutation.reset(); // limpia el error anterior
	};

	const country = COUNTRY_NAMES.of(place.countryCode) ?? place.countryCode;
	const location = place.city ? `${place.city}, ${country}` : country;

	return (
		<SidePanel title={place.name} subtitle={location} onClose={onClose}>
			{(place.favorite || place.wishlist) && (
				<div className={styles.badges}>
					{place.favorite && <span className={styles.badge}>Favorito</span>}
					{place.wishlist && <span className={styles.badge}>Wishlist</span>}
				</div>
			)}

			{place.notes && <p className={styles.notes}>{place.notes}</p>}

			<div className={styles.placeActions}>
				{isConfirmingDelete ? (
					<>
						<span>¿Borrar este lugar?</span>
						<button
							type="button"
							className={buttons.danger}
							onClick={handleDelete}
							disabled={deleteMutation.isPending}
						>
							{deleteMutation.isPending ? "Borrando..." : "Sí, borrar"}
						</button>
						<button type="button" className={buttons.link} onClick={cancelDelete}>
							Cancelar
						</button>
					</>
				) : (
					<>
						<button type="button" className={buttons.link} onClick={onEdit}>
							Editar
						</button>
						<button
							type="button"
							className={buttons.danger}
							onClick={() => setIsConfirmingDelete(true)}
						>
							Borrar
						</button>
					</>
				)}
			</div>

			{deleteMutation.isError && (
				<p className={styles.deleteError}>{getDeleteErrorMessage(deleteMutation.error)}</p>
			)}

			<div className={styles.sectionHeader}>
				<h3 className={styles.sectionTitle}>Visitas</h3>
				{!isAddingVisit && (
					<button type="button" className={buttons.link} onClick={() => setIsAddingVisit(true)}>
						+ Añadir visita
					</button>
				)}
			</div>

			{isAddingVisit && (
				<VisitForm placeId={place.id} onDone={() => setIsAddingVisit(false)} visit={null} />
			)}

			<VisitList placeId={place.id} />
		</SidePanel>
	);
}

export default PlacePanel;
