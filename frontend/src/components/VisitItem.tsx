import { useState } from "react";
import type { JSX } from "react";
import type { Visit } from "../types/visit";
import { useDeleteVisit } from "../hooks/useDeleteVisit";
import { formatVisitDate } from "../utils/formatVisitDate";
import VisitForm from "./VisitForm";
import buttons from "../styles/buttons.module.css";
import styles from "./VisitList.module.css";

const MAX_RATING = 5;

type ItemMode = "view" | "edit" | "confirmDelete";

function formatRating(rating: number): string {
	return "★".repeat(rating) + "☆".repeat(MAX_RATING - rating);
}

interface VisitItemProps {
	visit: Visit;
}

function VisitItem({ visit }: VisitItemProps): JSX.Element {
	const [mode, setMode] = useState<ItemMode>("view");
	const deleteMutation = useDeleteVisit(visit.placeId);

	if (mode === "edit") {
		return (
			<li className={styles.item}>
				<VisitForm placeId={visit.placeId} visit={visit} onDone={() => setMode("view")} />
			</li>
		);
	}

	const cancelDelete = (): void => {
		setMode("view");
		deleteMutation.reset();
	};

	return (
		<li className={styles.item}>
			<div className={styles.itemHeader}>
				<span className={styles.date}>{formatVisitDate(visit.visitDate, visit.datePrecision)}</span>
				{visit.rating !== null && (
					<span className={styles.rating} aria-label={`${visit.rating} de ${MAX_RATING}`}>
						{formatRating(visit.rating)}
					</span>
				)}
			</div>

			{visit.notes && <p className={styles.notes}>{visit.notes}</p>}

			<div className={styles.itemActions}>
				{mode === "confirmDelete" ? (
					<>
						<span>¿Borrar esta visita?</span>
						<button
							type="button"
							className={buttons.danger}
							onClick={() => deleteMutation.mutate(visit.id)}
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
							Editar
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
		</li>
	);
}

export default VisitItem;
