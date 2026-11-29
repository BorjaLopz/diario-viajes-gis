import type { JSX } from "react/jsx-runtime";
import { usePlaceVisits } from "../hooks/usePlaceVisits";
import { formatVisitDate } from "../utils/formatVisitDate";
import styles from "./VisitList.module.css";

const MAX_RATING = 5;

function formatRating(rating: number): string {
	return "★".repeat(rating) + "☆".repeat(MAX_RATING - rating);
}

interface VisitListProps {
	placeId: number;
}

function VisitList({ placeId }: VisitListProps): JSX.Element {
	const { data: visits, isPending, isError, error } = usePlaceVisits(placeId);

	if (isPending) {
		return <p className={styles.message}>Cargando visitas...</p>;
	}

	if (isError) {
		return <p className={styles.message}>{error.message}</p>;
	}

	if (visits.length === 0) {
		return <p className={styles.message}>Todavia no hay visitas. </p>;
	}

	return (
		<ul className={styles.list}>
			{visits.map((visit) => (
				<li key={visit.id} className={styles.item}>
					<div className={styles.itemHeader}>
						<span className={styles.date}>
							{formatVisitDate(visit.visitDate, visit.datePrecision)}
						</span>
						{visit.rating !== null && (
							<span className={styles.rating} aria-label={`${visit.rating} de ${MAX_RATING}`}>
								{formatRating(visit.rating)}
							</span>
						)}
					</div>
					{visit.notes && <p className={styles.notes}>{visit.notes}</p>}
				</li>
			))}
		</ul>
	);
}

export default VisitList;
