import { useEffect, useRef } from "react";
import type { JSX } from "react";
import type { YearTimeline as YearTimelineState } from "../hooks/useYearTimeline";
import styles from "./YearTimeline.module.css";

interface YearTimelineProps {
	years: number[];
	timeline: YearTimelineState;
	// Con un panel abierto se desvanece, como el dock
	hidden: boolean;
	// Con un año elegido: recorrer su ruta sobre el mapa
	onShowRoute: (year: number) => void;
}

// Línea de tiempo sobre el dock: filtra por año y reproduce los años en orden
function YearTimeline({ years, timeline, hidden, onShowRoute }: YearTimelineProps): JSX.Element {
	const activeRef = useRef<HTMLButtonElement>(null);
	const { year, playing } = timeline;

	// El año activo siempre a la vista, también mientras se reproduce
	useEffect(() => {
		activeRef.current?.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
	}, [year]);

	return (
		<nav
			className={styles.timeline}
			aria-label="Línea de tiempo"
			data-hidden={hidden}
			inert={hidden}
		>
			<button
				type="button"
				className={styles.play}
				aria-label={playing ? "Pausar" : "Reproducir los años"}
				onClick={playing ? timeline.stop : timeline.play}
			>
				<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
					{playing ? (
						<path d="M3.5 2.5v9M10.5 2.5v9" stroke="currentColor" strokeWidth="2.25" />
					) : (
						<path d="M4 2.25v9.5L11.5 7z" fill="currentColor" />
					)}
				</svg>
			</button>

			<ol className={styles.years}>
				<li>
					<button
						type="button"
						className={styles.year}
						aria-pressed={year === null}
						ref={year === null ? activeRef : undefined}
						onClick={() => timeline.select(null)}
					>
						Todos
					</button>
				</li>
				{years.map((item) => (
					<li key={item}>
						<button
							type="button"
							className={styles.year}
							aria-pressed={item === year}
							ref={item === year ? activeRef : undefined}
							onClick={() => timeline.select(item === year ? null : item)}
						>
							{item}
						</button>
					</li>
				))}
			</ol>

			{year !== null && !playing && (
				<button
					type="button"
					className={styles.route}
					aria-label={`Ver la ruta de ${year}`}
					onClick={() => onShowRoute(year)}
				>
					<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
						<circle cx="3.5" cy="12.5" r="1.75" fill="currentColor" />
						<circle cx="12.5" cy="3.5" r="1.75" fill="currentColor" />
						<path
							d="M3.5 12.5c0-3 3-3 4.5-4.5s0-3 2-4.5h2.5"
							fill="none"
							stroke="currentColor"
							strokeWidth="1.5"
							strokeLinecap="round"
							strokeDasharray="0.1 2.6"
						/>
					</svg>
					Ruta
				</button>
			)}
		</nav>
	);
}

export default YearTimeline;
