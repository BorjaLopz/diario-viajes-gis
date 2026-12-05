import type { ReactNode } from "react";
import type { Home } from "../types/home";
import type { Stats } from "../types/stats";
import { formatDateRange } from "../utils/formatDateRange";
import MarkerIcon from "./MarkerIcon";
import { BigNumber, DistanceSlide } from "./WrappedParts";
import WrappedRoute from "./WrappedRoute";
import styles from "./Wrapped.module.css";

/*
 * Contenido de cada diapositiva del resumen. Solo se incluyen las que tienen datos:
 * sin valoraciones no hay "mejor valorado", sin fotos no hay galería, etc.
 */

// Color de la ventana de cada diapositiva (el marco siempre es el mismo)
export type SlideTone = "ink" | "yellow" | "teal" | "red";

export interface WrappedSlide {
	id: string;
	tone: SlideTone;
	content: ReactNode;
}

const NUMBER = new Intl.NumberFormat("es-ES");
const COUNTRY_NAMES = new Intl.DisplayNames(["es"], { type: "region" });
const MONTH_NAME = new Intl.DateTimeFormat("es-ES", { month: "long" });
const LONG_DATE = new Intl.DateTimeFormat("es-ES", {
	day: "numeric",
	month: "long",
	year: "numeric",
});

const countryName = (code: string): string => COUNTRY_NAMES.of(code) ?? code;
const plural = (count: number, one: string, many: string): string => (count === 1 ? one : many);

// Fechas locales construidas por partes ("2024-05-01" con new Date() sería UTC)
function localDate(isoDate: string): Date {
	const [year, month, day] = isoDate.split("-").map(Number);
	return new Date(year, month - 1, day);
}

function tripDays(startDate: string, endDate: string): number {
	const DAY_MS = 86_400_000;
	return Math.round((localDate(endDate).getTime() - localDate(startDate).getTime()) / DAY_MS) + 1;
}

export function buildSlides(stats: Stats, home: Home | null): WrappedSlide[] {
	const isYear = stats.year !== null;
	const period = isYear ? `en ${stats.year}` : "en tu diario";
	const slides: WrappedSlide[] = [];

	slides.push({
		id: "intro",
		tone: "ink",
		content: (
			<>
				<p className={styles.kicker}>{isYear ? "Tu año viajero" : "Tu diario de viajes"}</p>
				<p className={styles.hero}>{isYear ? stats.year : "Todo"}</p>
				<p className={styles.text}>
					{isYear
						? "Lo que viste, lo lejos que llegaste y lo que más te gustó."
						: stats.firstYear !== null
							? `Todo lo que has recorrido desde ${stats.firstYear}.`
							: "Todo lo que has recorrido."}
				</p>
				<p className={styles.hint}>Toca o usa las flechas para avanzar</p>
			</>
		),
	});

	if (stats.placeCount === 0) {
		slides.push({
			id: "empty",
			tone: "teal",
			content: (
				<>
					<h2 className={styles.headline}>Aún no hay visitas {period}</h2>
					<p className={styles.text}>Añade alguna desde el mapa y vuelve aquí.</p>
				</>
			),
		});
		return slides;
	}

	slides.push({
		id: "places",
		tone: "yellow",
		content: (
			<>
				<p className={styles.kicker}>Lugares</p>
				<BigNumber value={stats.placeCount} />
				<p className={styles.text}>
					{plural(stats.placeCount, "lugar visitado", "lugares visitados")} {period}, en{" "}
					{NUMBER.format(stats.visitCount)} {plural(stats.visitCount, "visita", "visitas")}
					{stats.tripCount > 0 &&
						` y ${NUMBER.format(stats.tripCount)} ${plural(stats.tripCount, "viaje", "viajes")}`}
					.
				</p>
				{stats.newPlaceCount > 0 && (
					<p className={styles.footnote}>
						{stats.newPlaceCount === stats.placeCount
							? "Todos por primera vez."
							: `${NUMBER.format(stats.newPlaceCount)} por primera vez.`}
					</p>
				)}
			</>
		),
	});

	const newCountries = new Set(stats.newCountryCodes);
	slides.push({
		id: "countries",
		tone: "teal",
		content: (
			<>
				<p className={styles.kicker}>Países</p>
				<BigNumber value={stats.countries.length} />
				<p className={styles.text}>
					{newCountries.size > 0
						? `${plural(stats.countries.length, "país", "países")}, ${newCountries.size} ${plural(newCountries.size, "nuevo", "nuevos")} para ti.`
						: `${plural(stats.countries.length, "país", "países")} ${period}.`}
				</p>
				<ul className={styles.countries}>
					{stats.countries.map((country) => (
						<li
							key={country.countryCode}
							className={styles.country}
							data-new={newCountries.has(country.countryCode)}
						>
							<span className={styles.countryCode}>{country.countryCode}</span>
							{countryName(country.countryCode)}
							{newCountries.has(country.countryCode) && (
								<span className={styles.newBadge}>nuevo</span>
							)}
						</li>
					))}
				</ul>
			</>
		),
	});

	// Con una sola parada no hay recorrido que dibujar
	if (stats.route.length > 1) {
		slides.push({
			id: "route",
			tone: "ink",
			content: (
				<>
					<p className={styles.kicker}>Tu ruta</p>
					<WrappedRoute route={stats.route} />
					<p className={styles.text}>
						{NUMBER.format(stats.route.length)} paradas {period}, de la primera a la última.
					</p>
				</>
			),
		});
	}

	slides.push({
		id: "distance",
		tone: "ink",
		content: <DistanceSlide stats={stats} home={home} />,
	});

	if (stats.farthestPlace && home) {
		const farthest = stats.farthestPlace;
		slides.push({
			id: "farthest",
			tone: "red",
			content: (
				<>
					<p className={styles.kicker}>Lo más lejos</p>
					<h2 className={styles.headline}>{farthest.name}</h2>
					<p className={styles.text}>
						{countryName(farthest.countryCode)}, a{" "}
						<strong>{NUMBER.format(Math.round(farthest.distanceKm))} km</strong> de {home.name}.
					</p>
				</>
			),
		});
	}

	if (stats.longestTrip) {
		const trip = stats.longestTrip;
		const days = tripDays(trip.startDate, trip.endDate);
		slides.push({
			id: "longest-trip",
			tone: "yellow",
			content: (
				<>
					<p className={styles.kicker}>El viaje más largo</p>
					<div className={styles.tripTitle}>
						<MarkerIcon color={trip.color} shape={trip.markerShape} size={44} />
						<h2 className={styles.headline}>{trip.name}</h2>
					</div>
					<p className={styles.text}>
						<strong>
							{days} {plural(days, "día", "días")}
						</strong>{" "}
						· {formatDateRange(trip.startDate, trip.endDate)}
					</p>
				</>
			),
		});
	}

	const busiest = stats.busiestMonth ?? stats.busiestYear;
	if (busiest && busiest.placeCount > 1) {
		const label = stats.busiestMonth
			? MONTH_NAME.format(new Date(2000, busiest.period - 1, 1))
			: String(busiest.period);
		slides.push({
			id: "busiest",
			tone: "teal",
			content: (
				<>
					<p className={styles.kicker}>{stats.busiestMonth ? "Tu mes viajero" : "Tu gran año"}</p>
					<p className={styles.hero}>{label}</p>
					<p className={styles.text}>
						{NUMBER.format(busiest.placeCount)} lugares distintos en{" "}
						{stats.busiestMonth ? "un solo mes" : "un solo año"}.
					</p>
				</>
			),
		});
	}

	if (stats.topRated) {
		const top = stats.topRated;
		slides.push({
			id: "top-rated",
			tone: "red",
			content: (
				<>
					<p className={styles.kicker}>Lo que más te gustó</p>
					<p className={styles.stars} aria-label={`${top.rating} de 5 estrellas`}>
						{"★".repeat(top.rating)}
						<span className={styles.starsOff}>{"★".repeat(5 - top.rating)}</span>
					</p>
					<h2 className={styles.headline}>{top.name}</h2>
					<p className={styles.text}>{LONG_DATE.format(localDate(top.visitDate))}</p>
				</>
			),
		});
	}

	if (stats.photoUrls.length > 0) {
		slides.push({
			id: "photos",
			tone: "ink",
			content: (
				<>
					<p className={styles.kicker}>
						{NUMBER.format(stats.photoCount)} {plural(stats.photoCount, "foto", "fotos")}
					</p>
					<ul className={styles.gallery} data-count={Math.min(stats.photoUrls.length, 12)}>
						{stats.photoUrls.map((url, index) => (
							<li key={url} style={{ animationDelay: `${index * 50}ms` }}>
								<img src={url} alt="" loading="lazy" />
							</li>
						))}
					</ul>
				</>
			),
		});
	}

	slides.push({
		id: "outro",
		tone: "yellow",
		content: (
			<>
				<p className={styles.kicker}>{isYear ? `Así fue ${stats.year}` : "Hasta ahora"}</p>
				<dl className={styles.recap}>
					<div>
						<dt>Lugares</dt>
						<dd>{NUMBER.format(stats.placeCount)}</dd>
					</div>
					<div>
						<dt>Países</dt>
						<dd>{NUMBER.format(stats.countries.length)}</dd>
					</div>
					<div>
						<dt>Viajes</dt>
						<dd>{NUMBER.format(stats.tripCount)}</dd>
					</div>
					<div>
						<dt>Kilómetros</dt>
						<dd>{stats.distanceKm !== null ? NUMBER.format(Math.round(stats.distanceKm)) : "—"}</dd>
					</div>
				</dl>
				<p className={styles.text}>Y lo que queda por ver.</p>
			</>
		),
	});

	return slides;
}
