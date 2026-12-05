import type { JSX } from "react";
import type { GeolocationErrorReason, UserLocation } from "../hooks/useGeolocation";
import type { NearbyPlace } from "../utils/nearbyPlace";
import styles from "./LocationCard.module.css";

// Con más imprecisión que esto conviene revisar el punto antes de guardar (típico de la wifi)
const LOW_ACCURACY_METERS = 100;

const ERROR_MESSAGES: Record<GeolocationErrorReason, string> = {
	denied:
		"No hay permiso para ver tu ubicación. Actívalo en los ajustes del navegador para esta web y vuelve a intentarlo.",
	unavailable: "No se ha podido obtener tu ubicación. Comprueba que el GPS está activado.",
	timeout: "Tu ubicación está tardando demasiado. Vuelve a intentarlo, mejor al aire libre.",
	unsupported: "Este navegador no permite obtener la ubicación.",
};

const NUMBER_FORMAT = new Intl.NumberFormat("es", { maximumFractionDigits: 1 });

function formatMeters(meters: number): string {
	return meters < 1000 ? `${Math.round(meters)} m` : `${NUMBER_FORMAT.format(meters / 1000)} km`;
}

type LocationCardProps =
	| {
			kind: "located";
			location: UserLocation;
			nearby: NearbyPlace | null;
			onAddPlace: () => void;
			onAddVisit: (placeId: number) => void;
			onClose: () => void;
	  }
	| {
			kind: "error";
			reason: GeolocationErrorReason;
			onRetry: () => void;
			onClose: () => void;
	  };

// Tarjeta flotante tras pulsar "Ubicarme": dónde estás y qué puedes hacer ahí
function LocationCard(props: LocationCardProps): JSX.Element {
	return (
		<section className={styles.card} aria-live="polite" aria-label="Tu ubicación">
			<header className={styles.header}>
				<p className={styles.stamp}>
					{props.kind === "located"
						? `Estás aquí · ±${formatMeters(props.location.accuracy)}`
						: "Sin ubicación"}
				</p>
				<button type="button" className={styles.close} onClick={props.onClose} aria-label="Cerrar">
					<svg width="16" height="16" viewBox="0 0 18 18" aria-hidden="true">
						<path
							d="M4 4l10 10M14 4L4 14"
							stroke="currentColor"
							strokeWidth="1.75"
							strokeLinecap="round"
						/>
					</svg>
				</button>
			</header>

			{props.kind === "located" ? <LocatedBody {...props} /> : <ErrorBody {...props} />}
		</section>
	);
}

function LocatedBody({
	location,
	nearby,
	onAddPlace,
	onAddVisit,
}: Extract<LocationCardProps, { kind: "located" }>): JSX.Element {
	const isImprecise = location.accuracy > LOW_ACCURACY_METERS;

	return (
		<>
			{nearby && (
				<p className={styles.text}>
					Estás junto a <strong>{nearby.place.name}</strong> (a{" "}
					{formatMeters(nearby.distanceKm * 1000)}).
				</p>
			)}
			{isImprecise && (
				<p className={styles.hint}>
					Ubicación aproximada: revisa el punto en el mapa antes de guardar.
				</p>
			)}
			<div className={styles.actions}>
				{nearby ? (
					<>
						<button
							type="button"
							className={styles.primary}
							onClick={() => onAddVisit(nearby.place.id)}
						>
							Añadir visita
						</button>
						<button type="button" className={styles.secondary} onClick={onAddPlace}>
							Crear lugar nuevo
						</button>
					</>
				) : (
					<button type="button" className={styles.primary} onClick={onAddPlace}>
						Añadir lugar aquí
					</button>
				)}
			</div>
		</>
	);
}

function ErrorBody({
	reason,
	onRetry,
}: Extract<LocationCardProps, { kind: "error" }>): JSX.Element {
	return (
		<>
			<p className={styles.text}>{ERROR_MESSAGES[reason]}</p>
			{reason !== "unsupported" && (
				<div className={styles.actions}>
					<button type="button" className={styles.secondary} onClick={onRetry}>
						Reintentar
					</button>
				</div>
			)}
		</>
	);
}

export default LocationCard;
