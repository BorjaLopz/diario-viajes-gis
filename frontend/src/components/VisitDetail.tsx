import { useEffect, useRef, useState } from "react";
import type { JSX } from "react";
import type { Visit } from "../types/visit";
import { useDeleteVisit } from "../hooks/useDeleteVisit";
import { useTrips } from "../hooks/useTrips";
import { formatDateRange } from "../utils/formatDateRange";
import { formatVisitDate } from "../utils/formatVisitDate";
import { isPlannedVisit } from "../utils/plannedVisit";
import { formatNights, stayNights } from "../utils/stayNights";
import VisitForm from "./VisitForm";
import PhotoGallery from "./PhotoGallery";
import buttons from "../styles/buttons.module.css";
import styles from "./VisitDetail.module.css";

const MAX_RATING = 5;

type DetailMode = "view" | "edit" | "confirmDelete";

// Un día ("3 de agosto de 2024") o una estancia ("3–6 ago 2024 · 3 noches")
function formatVisitDates(visit: Visit): string {
	if (visit.endDate) {
		const nights = stayNights(visit.visitDate, visit.endDate);
		return `${formatDateRange(visit.visitDate, visit.endDate)} · ${formatNights(nights)}`;
	}
	return formatVisitDate(visit.visitDate, visit.datePrecision);
}

function formatRating(rating: number): string {
	return "★".repeat(rating) + "☆".repeat(MAX_RATING - rating);
}

interface VisitDetailProps {
	visit: Visit;
	onBack: () => void;
}

// Una visita abierta dentro de la ficha del lugar: fecha, valoración, notas y galería
function VisitDetail({ visit, onBack }: VisitDetailProps): JSX.Element {
	const [mode, setMode] = useState<DetailMode>("view");
	const deleteMutation = useDeleteVisit();
	const backRef = useRef<HTMLButtonElement>(null);
	const { data: trips } = useTrips();
	const trip = trips?.find((candidate) => candidate.id === visit.tripId) ?? null;

	// Al entrar, el foco va a "volver" (para teclado y lector de pantalla) y el panel sube arriba
	useEffect(() => {
		backRef.current?.focus({ preventScroll: true });
		backRef.current?.scrollIntoView({ block: "nearest" });
	}, []);

	const cancelDelete = (): void => {
		setMode("view");
		deleteMutation.reset();
	};

	// Sin onSuccess: al borrar, la visita desaparece de la lista y PlacePanel vuelve solo
	// a la cuadrícula (y este componente se desmonta)
	const handleDelete = (): void => {
		deleteMutation.mutate(visit.id);
	};

	return (
		<div className={styles.detail}>
			<button ref={backRef} type="button" className={styles.back} onClick={onBack}>
				<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
					<path
						d="M10 3L5 8l5 5"
						fill="none"
						stroke="currentColor"
						strokeWidth="1.75"
						strokeLinecap="round"
						strokeLinejoin="round"
					/>
				</svg>
				Todas las visitas
			</button>

			{mode === "edit" ? (
				<VisitForm
					placeId={visit.placeId}
					visit={visit}
					onSaved={() => setMode("view")}
					onCancel={() => setMode("view")}
				/>
			) : (
				<>
					<div className={styles.header}>
						<h3 className={styles.date}>{formatVisitDates(visit)}</h3>
						{visit.rating !== null && (
							<span className={styles.rating} aria-label={`${visit.rating} de ${MAX_RATING}`}>
								{formatRating(visit.rating)}
							</span>
						)}
					</div>

					{isPlannedVisit(visit) && (
						<p className={styles.planned}>Prevista · aún no cuenta en el resumen</p>
					)}

					{trip && <p className={styles.trip}>Viaje: {trip.name}</p>}

					{visit.notes && <p className={styles.notes}>{visit.notes}</p>}

					<PhotoGallery visitId={visit.id} />

					<div className={styles.actions}>
						{mode === "confirmDelete" ? (
							<>
								<span>¿Borrar esta visita y sus fotos?</span>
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
								<button type="button" className={buttons.link} onClick={() => setMode("edit")}>
									Editar visita
								</button>
								<button
									type="button"
									className={buttons.danger}
									onClick={() => setMode("confirmDelete")}
								>
									Borrar
								</button>
							</>
						)}
					</div>

					{deleteMutation.isError && <p className={styles.error}>{deleteMutation.error.message}</p>}
				</>
			)}
		</div>
	);
}

export default VisitDetail;
