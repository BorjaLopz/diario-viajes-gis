import type { JSX } from "react";
import type { Visit } from "../types/visit";
import { formatVisitDateShort } from "../utils/formatVisitDate";
import { isPlannedVisit } from "../utils/plannedVisit";
import { visitYear } from "../map/placeCover";
import styles from "./VisitGrid.module.css";

const MAX_RATING = 5;

interface VisitGridProps {
	visits: Visit[];
	// Año filtrado en el mapa: las visitas de otros años se atenúan (null = ninguna)
	highlightYear: number | null;
	onSelect: (visitId: number) => void;
	onAdd: () => void;
}

// Las visitas de un lugar como diapositivas: portada, fecha estampada y valoración.
// La última casilla sirve para añadir una visita nueva.
function VisitGrid({ visits, highlightYear, onSelect, onAdd }: VisitGridProps): JSX.Element {
	return (
		<ul className={styles.grid}>
			{visits.map((visit) => {
				const date = formatVisitDateShort(visit.visitDate, visit.datePrecision);
				return (
					<li key={visit.id}>
						<button
							type="button"
							className={styles.slide}
							data-other-year={
								highlightYear !== null && visitYear(visit.visitDate) !== highlightYear
									? ""
									: undefined
							}
							onClick={() => onSelect(visit.id)}
							aria-label={`Ver la visita de ${date}`}
						>
							<span className={styles.window}>
								{visit.coverThumbnailUrl ? (
									<img
										src={visit.coverThumbnailUrl}
										alt=""
										loading="lazy"
										className={styles.image}
									/>
								) : (
									<svg
										className={styles.placeholder}
										width="28"
										height="28"
										viewBox="0 0 28 28"
										aria-hidden="true"
									>
										<rect
											x="3"
											y="7"
											width="22"
											height="16"
											rx="3"
											fill="none"
											stroke="currentColor"
											strokeWidth="1.5"
										/>
										<circle
											cx="14"
											cy="15"
											r="4.5"
											fill="none"
											stroke="currentColor"
											strokeWidth="1.5"
										/>
										<path
											d="M10 7l1.5-2.5h5L18 7"
											fill="none"
											stroke="currentColor"
											strokeWidth="1.5"
										/>
									</svg>
								)}
							</span>
							<span className={styles.caption}>
								<span className={styles.stamp}>{date}</span>
								{isPlannedVisit(visit) ? (
									<span className={styles.planned}>Prevista</span>
								) : (
									visit.rating !== null && (
										<span className={styles.rating} aria-label={`${visit.rating} de ${MAX_RATING}`}>
											{"★".repeat(visit.rating)}
										</span>
									)
								)}
							</span>
						</button>
					</li>
				);
			})}
			<li>
				<button type="button" className={styles.addSlide} onClick={onAdd}>
					<span className={styles.plus} aria-hidden="true">
						+
					</span>
					Añadir visita
				</button>
			</li>
		</ul>
	);
}

export default VisitGrid;
