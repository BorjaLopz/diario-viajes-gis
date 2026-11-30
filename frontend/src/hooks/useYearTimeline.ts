import { useEffect, useState } from "react";

// Tiempo que se queda cada año en pantalla al reproducir la línea de tiempo
const STEP_MS = 1600;

export interface YearTimeline {
	// Año filtrado; null = todos
	year: number | null;
	// Reproduciendo: el mapa va acumulando los lugares año a año
	playing: boolean;
	select: (year: number | null) => void;
	play: () => void;
	stop: () => void;
}

// years: años con visitas, de menor a mayor
export function useYearTimeline(years: number[]): YearTimeline {
	const [selectedYear, setSelectedYear] = useState<number | null>(null);
	const [playing, setPlaying] = useState(false);

	// Si el año elegido deja de tener visitas (se borraron), el filtro deja de aplicarse solo
	const year = selectedYear !== null && years.includes(selectedYear) ? selectedYear : null;

	useEffect(() => {
		if (!playing) {
			return;
		}
		const timer = window.setTimeout(() => {
			const index = year === null ? -1 : years.indexOf(year);
			if (index + 1 < years.length) {
				setSelectedYear(years[index + 1]);
			} else {
				// Al terminar se vuelve a ver todo
				setPlaying(false);
				setSelectedYear(null);
			}
		}, STEP_MS);
		return () => window.clearTimeout(timer);
	}, [playing, year, years]);

	return {
		year,
		playing,
		select: (nextYear) => {
			setPlaying(false);
			setSelectedYear(nextYear);
		},
		play: () => {
			if (years.length === 0) {
				return;
			}
			setSelectedYear(years[0]);
			setPlaying(true);
		},
		stop: () => setPlaying(false),
	};
}
