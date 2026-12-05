import type { JSX } from "react";
import type { MapStyle } from "../hooks/useMapStyle";
import styles from "./LocateButton.module.css";

interface MapStyleButtonProps {
	mapStyle: MapStyle;
	hidden: boolean;
	raised: boolean;
	onChange: (style: MapStyle) => void;
}

// Encima de "Ubicarme": cambia el mapa base entre oscuro y claro
function MapStyleButton({ mapStyle, hidden, raised, onChange }: MapStyleButtonProps): JSX.Element {
	const next: MapStyle = mapStyle === "dark" ? "light" : "dark";
	const label = next === "light" ? "Mapa claro" : "Mapa oscuro";
	return (
		<button
			type="button"
			className={`${styles.button} ${styles.secondButton}`}
			data-hidden={hidden}
			data-raised={raised}
			inert={hidden}
			aria-label={label}
			title={label}
			onClick={() => onChange(next)}
		>
			{/* Luna para pasar a oscuro, sol para pasar a claro */}
			{next === "dark" ? (
				<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
					<path
						d="M16.5 12.2A7 7 0 0 1 7.8 3.5a7 7 0 1 0 8.7 8.7Z"
						fill="none"
						stroke="currentColor"
						strokeWidth="1.75"
						strokeLinejoin="round"
					/>
				</svg>
			) : (
				<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
					<circle cx="10" cy="10" r="3.5" fill="none" stroke="currentColor" strokeWidth="1.75" />
					<path
						d="M10 1.5v2M10 16.5v2M1.5 10h2M16.5 10h2M4 4l1.4 1.4M14.6 14.6 16 16M4 16l1.4-1.4M14.6 5.4 16 4"
						stroke="currentColor"
						strokeWidth="1.75"
						strokeLinecap="round"
					/>
				</svg>
			)}
		</button>
	);
}

export default MapStyleButton;
