import { useState } from "react";
import type { JSX } from "react";
import type { Place } from "../types/place";
import SidePanel from "./SidePanel";
import VisitForm from "./VisitForm";
import VisitDetail from "./VisitDetail";
import VisitGrid from "./VisitGrid";
import styles from "./PlacePanel.module.css";
import buttons from "../styles/buttons.module.css";
import { ApiError } from "../api/client";
import { useDeletePlace } from "../hooks/useDeletePlace";
import { usePlaceVisits } from "../hooks/usePlaceVisits";
import type { Visit } from "../types/visit";

const NO_VISITS: Visit[] = [];

// Qué muestra el cuerpo de la ficha: la cuadrícula de visitas, el alta de una o una visita abierta
type VisitView = { kind: "grid" } | { kind: "add" } | { kind: "visit"; visitId: number };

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
	// Abrir directamente el alta de visita (p. ej. desde "Ubicarme", junto a un lugar ya guardado)
	startWithNewVisit?: boolean;
}

function PlacePanel({
	place,
	onClose,
	onEdit,
	onDeleted,
	startWithNewVisit = false,
}: PlacePanelProps): JSX.Element {
	const [visitView, setVisitView] = useState<VisitView>(
		startWithNewVisit ? { kind: "add" } : { kind: "grid" },
	);
	const { data: visits = NO_VISITS, isPending, isError, error } = usePlaceVisits(place.id);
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
	const showGrid = (): void => setVisitView({ kind: "grid" });

	// Se guarda el id y se deriva la visita: si se borra, deja de existir y se vuelve a la cuadrícula
	const openVisit =
		visitView.kind === "visit" ? visits.find((visit) => visit.id === visitView.visitId) : undefined;
	if (openVisit) {
		return (
			<SidePanel title={place.name} subtitle={location} onClose={onClose}>
				<VisitDetail key={openVisit.id} visit={openVisit} onBack={showGrid} />
			</SidePanel>
		);
	}

	return (
		<SidePanel title={place.name} subtitle={location} onClose={onClose}>
			{(place.favorite || place.wishlist) && (
				<div className={styles.badges}>
					{place.favorite && <span className={`${styles.badge} ${styles.favorite}`}>Favorito</span>}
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
				{visits.length > 0 && <span className={styles.count}>{visits.length}</span>}
			</div>

			{visitView.kind === "add" ? (
				<VisitForm
					placeId={place.id}
					// La mutación espera al refetch: al volver, la visita nueva ya está en la lista
					onSaved={(saved) => setVisitView({ kind: "visit", visitId: saved.id })}
					onCancel={showGrid}
					visit={null}
					startWithToday={startWithNewVisit}
				/>
			) : isPending ? (
				<p className={styles.message}>Cargando visitas…</p>
			) : isError ? (
				<p className={styles.message}>{error.message}</p>
			) : (
				<VisitGrid
					visits={visits}
					onSelect={(visitId) => setVisitView({ kind: "visit", visitId })}
					onAdd={() => setVisitView({ kind: "add" })}
				/>
			)}
		</SidePanel>
	);
}

export default PlacePanel;
