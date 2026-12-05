import type { JSX } from "react";
import styles from "./LocateButton.module.css";

interface LocateButtonProps {
	hidden: boolean;
	// Con la línea de tiempo en pantalla, el botón se coloca por encima de ella (en el móvil)
	raised: boolean;
	locating: boolean;
	onClick: () => void;
}

// Botón flotante "Ubicarme": abajo a la derecha, al alcance del pulgar
function LocateButton({ hidden, raised, locating, onClick }: LocateButtonProps): JSX.Element {
	return (
		<button
			type="button"
			className={styles.button}
			data-hidden={hidden}
			data-raised={raised}
			inert={hidden}
			aria-label={locating ? "Buscando tu ubicación" : "Ubicarme"}
			title="Ubicarme"
			aria-busy={locating}
			disabled={locating}
			onClick={onClick}
		>
			<svg className={styles.icon} width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
				<circle cx="10" cy="10" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.75" />
				<circle cx="10" cy="10" r="2" fill="currentColor" />
				<path
					d="M10 1.5v3M10 15.5v3M1.5 10h3M15.5 10h3"
					stroke="currentColor"
					strokeWidth="1.75"
					strokeLinecap="round"
				/>
			</svg>
		</button>
	);
}

export default LocateButton;
