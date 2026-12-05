import { useState } from "react";
import type { JSX } from "react";
import type { Place } from "../types/place";
import SidePanel from "./SidePanel";
import VisitForm from "./VisitForm";
import VisitDetail from "./VisitDetail";
import VisitGrid from "./VisitGrid";
import PlaceHero from "./PlaceHero";
import ActionMenu from "./ActionMenu";
import styles from "./PlacePanel.module.css";
import buttons from "../styles/buttons.module.css";
import { ApiError } from "../api/client";
import { useDeletePlace } from "../hooks/useDeletePlace";
import { usePlaceVisits } from "../hooks/usePlaceVisits";
import type { NewVisitDefaults, Visit } from "../types/visit";
import { visitYear } from "../map/placeCover";

const NO_VISITS: Visit[] = [];

// Qué muestra el cuerpo de la ficha: la cuadrícula de visitas, el alta de una o una visita abierta
type VisitView = { kind: "grid" } | { kind: "add" } | { kind: "visit"; visitId: number };

// Visita con portada: la que puede ir como foto principal de la ficha
type VisitWithCover = Visit & { coverThumbnailUrl: string; coverPreviewUrl: string };

function hasCover(visit: Visit): visit is VisitWithCover {
	return visit.coverThumbnailUrl !== null && visit.coverPreviewUrl !== null;
}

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
	// Abrir directamente el alta de visita con estos valores (desde "Ubicarme" o desde un viaje)
	newVisit?: NewVisitDefaults;
	// Abrir directamente una visita (desde la ficha de un viaje)
	initialVisitId?: number;
	// Año filtrado en el mapa: la foto principal es de ese año y las visitas de otros se atenúan
	year: number | null;
}

function initialVisitView(newVisit?: NewVisitDefaults, initialVisitId?: number): VisitView {
	if (newVisit) {
		return { kind: "add" };
	}
	return initialVisitId !== undefined
		? { kind: "visit", visitId: initialVisitId }
		: { kind: "grid" };
}

function PlacePanel({
	place,
	onClose,
	onEdit,
	onDeleted,
	newVisit,
	initialVisitId,
	year,
}: PlacePanelProps): JSX.Element {
	const [visitView, setVisitView] = useState<VisitView>(() =>
		initialVisitView(newVisit, initialVisitId),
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
	const visitCount = visits.length === 1 ? "1 visita" : `${visits.length} visitas`;
	const subtitle = visits.length > 0 ? `${location} · ${visitCount}` : location;
	const showGrid = (): void => setVisitView({ kind: "grid" });
	// Las visitas llegan de la más reciente a la más antigua: la primera con fotos es la portada
	// (con un año filtrado, la primera de ese año; si ese año no tiene fotos, no hay foto principal)
	const heroVisit = visits
		.filter((visit) => year === null || visitYear(visit.visitDate) === year)
		.find(hasCover);

	const favoriteStar = place.favorite ? (
		<span className={styles.star} role="img" aria-label="Favorito">
			★
		</span>
	) : null;
	const menu = (
		<ActionMenu
			label="Acciones del lugar"
			actions={[
				{ label: "Editar lugar", onSelect: onEdit },
				{ label: "Borrar lugar", onSelect: () => setIsConfirmingDelete(true), danger: true },
			]}
		/>
	);

	// Se guarda el id y se deriva la visita: si se borra, deja de existir y se vuelve a la cuadrícula
	const openVisit =
		visitView.kind === "visit" ? visits.find((visit) => visit.id === visitView.visitId) : undefined;
	if (openVisit) {
		return (
			<SidePanel
				title={place.name}
				subtitle={subtitle}
				titleAccessory={favoriteStar}
				onClose={onClose}
			>
				<VisitDetail key={openVisit.id} visit={openVisit} onBack={showGrid} />
			</SidePanel>
		);
	}

	return (
		<SidePanel
			title={place.name}
			subtitle={subtitle}
			titleAccessory={favoriteStar}
			actions={menu}
			onClose={onClose}
		>
			{place.wishlist && (
				<div className={styles.badges}>
					<span className={styles.badge}>Wishlist</span>
				</div>
			)}

			{isConfirmingDelete && (
				<div className={styles.confirmDelete}>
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
				</div>
			)}

			{deleteMutation.isError && (
				<p className={styles.deleteError}>{getDeleteErrorMessage(deleteMutation.error)}</p>
			)}

			{heroVisit && visitView.kind !== "add" && (
				<PlaceHero
					key={heroVisit.id}
					visit={heroVisit}
					onOpen={() => setVisitView({ kind: "visit", visitId: heroVisit.id })}
				/>
			)}

			{place.notes && <p className={styles.notes}>{place.notes}</p>}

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
					defaults={newVisit}
				/>
			) : isPending ? (
				<p className={styles.message}>Cargando visitas…</p>
			) : isError ? (
				<p className={styles.message}>{error.message}</p>
			) : (
				<VisitGrid
					visits={visits}
					highlightYear={year}
					onSelect={(visitId) => setVisitView({ kind: "visit", visitId })}
					onAdd={() => setVisitView({ kind: "add" })}
				/>
			)}
		</SidePanel>
	);
}

export default PlacePanel;
