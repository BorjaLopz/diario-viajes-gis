import { useState } from "react";
import type { JSX } from "react";
import type { Visit } from "../types/visit";
import { formatVisitDate } from "../utils/formatVisitDate";
import styles from "./PlaceHero.module.css";

const MAX_RATING = 5;

interface PlaceHeroProps {
	// Visita cuya portada se muestra (la más reciente con fotos)
	visit: Visit & { coverThumbnailUrl: string; coverPreviewUrl: string };
	onOpen: () => void;
}

// Foto grande de la ficha: la miniatura (ya en caché por la cuadrícula) hasta que llega la grande
function PlaceHero({ visit, onOpen }: PlaceHeroProps): JSX.Element {
	const [isPreviewLoaded, setIsPreviewLoaded] = useState(false);
	const date = formatVisitDate(visit.visitDate, visit.datePrecision);

	return (
		<button
			type="button"
			className={styles.hero}
			onClick={onOpen}
			aria-label={`Ver la visita de ${date}`}
		>
			<img src={visit.coverThumbnailUrl} alt="" className={styles.image} />
			<img
				src={visit.coverPreviewUrl}
				alt=""
				className={styles.image}
				data-loaded={isPreviewLoaded}
				onLoad={() => setIsPreviewLoaded(true)}
			/>
			<span className={styles.caption}>
				<span className={styles.stamp}>{date}</span>
				{visit.rating !== null && (
					<span className={styles.rating} aria-label={`${visit.rating} de ${MAX_RATING}`}>
						{"★".repeat(visit.rating)}
					</span>
				)}
			</span>
		</button>
	);
}

export default PlaceHero;
