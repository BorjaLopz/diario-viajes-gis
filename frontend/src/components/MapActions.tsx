import type { JSX } from "react";
import { useLogout } from "../hooks/useLogout";
import styles from "./MapActions.module.css";

interface MapActionsProps {
	// Con un panel abierto se desvanecen (quitarlos de golpe se notaba como un salto)
	hidden: boolean;
	onImport: () => void;
}

// Botones flotantes arriba a la derecha: importar viajes y cerrar sesión
function MapActions({ hidden, onImport }: MapActionsProps): JSX.Element {
	const logoutMutation = useLogout();

	return (
		// inert: ocultos, tampoco se alcanzan con el teclado ni el lector de pantalla
		<div className={styles.actions} data-hidden={hidden} inert={hidden}>
			<button type="button" className={styles.button} onClick={onImport}>
				<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
					<path
						d="M8 2v8M4.5 6.5L8 10l3.5-3.5M2.5 13.5h11"
						fill="none"
						stroke="currentColor"
						strokeWidth="1.75"
						strokeLinecap="round"
						strokeLinejoin="round"
					/>
				</svg>
				Importar viajes
			</button>
			<button
				type="button"
				className={styles.iconButton}
				aria-label="Cerrar sesión"
				title="Cerrar sesión"
				disabled={logoutMutation.isPending}
				onClick={() => logoutMutation.mutate()}
			>
				<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
					<path
						d="M6 2.5H3.5a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1H6M10.5 11L13.5 8l-3-3M13.5 8H6"
						fill="none"
						stroke="currentColor"
						strokeWidth="1.75"
						strokeLinecap="round"
						strokeLinejoin="round"
					/>
				</svg>
			</button>
		</div>
	);
}

export default MapActions;
