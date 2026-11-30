import type { JSX } from "react";
import { usePlaceVisits } from "../hooks/usePlaceVisits";
import VisitItem from "./VisitItem";
import styles from "./VisitList.module.css";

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
		return <p className={styles.message}>Todavía no hay visitas.</p>;
	}

	return (
		<ul className={styles.list}>
			{visits.map((visit) => (
				<VisitItem key={visit.id} visit={visit} />
			))}
		</ul>
	);
}

export default VisitList;
