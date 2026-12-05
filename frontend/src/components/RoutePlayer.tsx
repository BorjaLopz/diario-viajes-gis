import { useEffect, useMemo } from "react";
import type { JSX } from "react";
import { useRoutePlayback } from "../hooks/useRoutePlayback";
import { useStats } from "../hooks/useStats";
import type { RouteFrame } from "../map/routeTimeline";
import type { RoutePoint } from "../types/stats";
import { distanceKm } from "../utils/distanceKm";
import { formatVisitDateStamp } from "../utils/formatVisitDate";
import styles from "./RoutePlayer.module.css";

const COUNTRY_NAMES = new Intl.DisplayNames(["es"], { type: "region" });

// Peso de un tramo según su distancia, en escala logarítmica: cruzar la ciudad ≈ 1, ir a otra
// región ≈ 1,5, un vuelo dentro de Europa ≈ 2,3 y uno transatlántico ≈ 3,2
function segmentWeight(km: number): number {
	return 1 + Math.log10(1 + km / 50);
}

interface RoutePlayerProps {
	year: number;
	// Con un panel abierto se desvanece, como la línea de tiempo (la ruta sigue en el mapa)
	hidden: boolean;
	onRouteLoaded: (route: RoutePoint[]) => void;
	onFrame: (frame: RouteFrame) => void;
	onClose: () => void;
}

// La ruta de un año recorriéndose sobre el mapa, con la fecha y el sitio de cada parada
function RoutePlayer({
	year,
	hidden,
	onRouteLoaded,
	onFrame,
	onClose,
}: RoutePlayerProps): JSX.Element {
	const { data: stats, isPending, isError } = useStats(year);
	const route = stats?.route;

	useEffect(() => {
		if (route && route.length > 0) {
			onRouteLoaded(route);
		}
	}, [route, onRouteLoaded]);

	return (
		<section
			className={styles.player}
			aria-label={`Ruta de ${year}`}
			data-hidden={hidden}
			inert={hidden}
		>
			{route && route.length > 0 ? (
				<RouteControls route={route} onFrame={onFrame} />
			) : (
				<p className={styles.message}>
					{isPending
						? "Cargando la ruta..."
						: isError
							? "No se ha podido cargar la ruta."
							: `Sin paradas en ${year}.`}
				</p>
			)}
			<button type="button" className={styles.close} aria-label="Cerrar la ruta" onClick={onClose}>
				<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
					<path
						d="M3 3l8 8M11 3l-8 8"
						stroke="currentColor"
						strokeWidth="1.75"
						strokeLinecap="round"
					/>
				</svg>
			</button>
		</section>
	);
}

interface RouteControlsProps {
	route: RoutePoint[];
	onFrame: (frame: RouteFrame) => void;
}

// Aparte para que la reproducción arranque con la ruta ya cargada
function RouteControls({ route, onFrame }: RouteControlsProps): JSX.Element {
	const weights = useMemo(
		() => route.slice(1).map((stop, index) => segmentWeight(distanceKm(route[index], stop))),
		[route],
	);
	const playback = useRoutePlayback(weights, onFrame);
	const stop = route[playback.index];
	const country = stop.countryCode ? COUNTRY_NAMES.of(stop.countryCode) : null;
	const canPlay = route.length > 1;

	return (
		<>
			{canPlay && (
				<button
					type="button"
					className={styles.play}
					aria-label={playback.playing ? "Pausar" : playback.finished ? "Repetir" : "Seguir"}
					onClick={playback.toggle}
				>
					<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
						{playback.playing ? (
							<path d="M3.5 2.5v9M10.5 2.5v9" stroke="currentColor" strokeWidth="2.25" />
						) : playback.finished ? (
							<path
								d="M2.75 7a4.25 4.25 0 1 0 1.25-3M2.5 1.5V4.25h2.75"
								fill="none"
								stroke="currentColor"
								strokeWidth="1.75"
								strokeLinecap="round"
								strokeLinejoin="round"
							/>
						) : (
							<path d="M4 2.25v9.5L11.5 7z" fill="currentColor" />
						)}
					</svg>
				</button>
			)}
			{/* key: cada parada nueva entra con su animación; aria-live lo anuncia */}
			<p className={styles.stop} key={playback.index} aria-live="polite">
				<span className={styles.date}>
					{formatVisitDateStamp(stop.visitDate, stop.datePrecision)}
				</span>
				<span className={styles.place}>
					{stop.name}
					{country && <span className={styles.country}> · {country}</span>}
				</span>
			</p>
			<span className={styles.counter}>
				{playback.index + 1}/{route.length}
			</span>
		</>
	);
}

export default RoutePlayer;
