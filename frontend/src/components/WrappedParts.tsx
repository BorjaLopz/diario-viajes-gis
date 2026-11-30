import { useState } from "react";
import type { JSX } from "react";
import { useCountUp } from "../hooks/useCountUp";
import type { Home } from "../types/home";
import type { Stats } from "../types/stats";
import HomePicker from "./HomePicker";
import styles from "./Wrapped.module.css";

// Piezas con estado del resumen (en su propio archivo para que Fast Refresh funcione)

const NUMBER = new Intl.NumberFormat("es-ES");
const EARTH_CIRCUMFERENCE_KM = 40_075;
const plural = (count: number, one: string, many: string): string => (count === 1 ? one : many);

// "12 % de una vuelta al mundo" o "1,4 vueltas al mundo"
function earthComparison(km: number): string {
	const laps = km / EARTH_CIRCUMFERENCE_KM;
	if (laps >= 1) {
		const formatted = laps.toLocaleString("es-ES", { maximumFractionDigits: 1 });
		return `${formatted} ${plural(laps, "vuelta", "vueltas")} al mundo`;
	}
	const percent = (laps * 100).toLocaleString("es-ES", {
		maximumFractionDigits: laps < 0.1 ? 1 : 0,
	});
	return `El ${percent} % de una vuelta al mundo`;
}

// Número grande que cuenta desde 0 al aparecer la diapositiva
export function BigNumber({ value, unit }: { value: number; unit?: string }): JSX.Element {
	const shown = useCountUp(value);
	return (
		<p className={styles.big}>
			{/* Los lectores de pantalla leen el valor final, no la cuenta */}
			<span aria-hidden="true">{NUMBER.format(Math.round(shown))}</span>
			<span className={styles.visuallyHidden}>{NUMBER.format(Math.round(value))}</span>
			{unit && <span className={styles.unit}>{unit}</span>}
		</p>
	);
}

export function DistanceSlide({ stats, home }: { stats: Stats; home: Home | null }): JSX.Element {
	const [isChangingHome, setIsChangingHome] = useState(false);

	if (stats.distanceKm === null || home === null || isChangingHome) {
		return (
			<>
				<p className={styles.kicker}>Kilómetros</p>
				<h2 className={styles.headline}>
					{home === null ? "¿Desde dónde sales de viaje?" : "¿Cuál es tu casa ahora?"}
				</h2>
				<p className={styles.text}>
					Cada viaje cuenta como ida y vuelta desde casa. Indícala una vez y se calculan los
					kilómetros de todos tus resúmenes.
				</p>
				<HomePicker onSaved={() => setIsChangingHome(false)} />
			</>
		);
	}

	return (
		<>
			<p className={styles.kicker}>Kilómetros</p>
			<BigNumber value={stats.distanceKm} unit="km" />
			<p className={styles.text}>{earthComparison(stats.distanceKm)}</p>
			<p className={styles.footnote}>
				Ida y vuelta desde {home.name} en cada viaje ·{" "}
				<button
					type="button"
					className={styles.inlineButton}
					onClick={() => setIsChangingHome(true)}
				>
					Cambiar casa
				</button>
			</p>
		</>
	);
}
