import type { JSX } from "react";
import styles from "./MapHint.module.css";

interface MapHintProps {
	text: string;
	onCancel: () => void;
}

// Aviso sobre el dock mientras se espera un toque en el mapa (p. ej. para colocar un lugar)
function MapHint({ text, onCancel }: MapHintProps): JSX.Element {
	return (
		<div className={styles.hint} role="status">
			<span>{text}</span>
			<button type="button" className={styles.cancel} onClick={onCancel}>
				Cancelar
			</button>
		</div>
	);
}

export default MapHint;
