import { useCallback, useId, useRef, useState } from "react";
import type { JSX } from "react";
import { useEscapeKey } from "../hooks/useEscapeKey";
import styles from "./MapDock.module.css";

interface MapDockProps {
	// Con un panel abierto se desvanece (el panel ya ocupa ese sitio en el móvil)
	hidden: boolean;
	onTrips: () => void;
	onAddHere: () => void;
	onAddOnMap: () => void;
	// Sin visitas no hay nada que resumir
	summaryDisabled: boolean;
	// Año filtrado en la línea de tiempo; null = todo el diario
	summaryYear: number | null;
	onSummary: () => void;
}

// Barra de abajo: lo que se hace a diario (viajes, añadir, resumen), siempre al alcance del pulgar
function MapDock({
	hidden,
	onTrips,
	onAddHere,
	onAddOnMap,
	summaryDisabled,
	summaryYear,
	onSummary,
}: MapDockProps): JSX.Element {
	const [isAddOpen, setIsAddOpen] = useState(false);
	const addButtonRef = useRef<HTMLButtonElement>(null);
	const menuId = useId();

	const closeAddMenu = useCallback(() => {
		setIsAddOpen(false);
		addButtonRef.current?.focus();
	}, []);
	useEscapeKey(isAddOpen, closeAddMenu);

	function runAndClose(action: () => void): void {
		setIsAddOpen(false);
		action();
	}

	return (
		<nav className={styles.dock} aria-label="Acciones" data-hidden={hidden} inert={hidden}>
			<button type="button" className={styles.side} onClick={onTrips}>
				<svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
					<path
						d="M11 20s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"
						fill="none"
						stroke="currentColor"
						strokeWidth="1.75"
						strokeLinejoin="round"
					/>
					<circle cx="11" cy="9" r="2.25" fill="currentColor" />
				</svg>
				Viajes
			</button>

			<div className={styles.addWrap}>
				<button
					type="button"
					ref={addButtonRef}
					className={styles.add}
					aria-label="Añadir lugar"
					aria-expanded={isAddOpen}
					aria-controls={menuId}
					onClick={() => setIsAddOpen((open) => !open)}
				>
					<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
						<path
							d="M12 4v16M4 12h16"
							stroke="currentColor"
							strokeWidth="2.5"
							strokeLinecap="round"
						/>
					</svg>
				</button>

				{/* Fondo invisible: el toque que cierra el menú no llega al mapa */}
				{isAddOpen && <div className={styles.backdrop} onClick={() => setIsAddOpen(false)} />}
				{isAddOpen && (
					<div className={styles.menu} id={menuId}>
						<button type="button" className={styles.item} onClick={() => runAndClose(onAddHere)}>
							<span className={styles.itemTitle}>Aquí</span>
							<span className={styles.itemDetail}>Donde estás ahora</span>
						</button>
						<button type="button" className={styles.item} onClick={() => runAndClose(onAddOnMap)}>
							<span className={styles.itemTitle}>Tocar en el mapa</span>
							<span className={styles.itemDetail}>Eliges el punto tú</span>
						</button>
					</div>
				)}
			</div>

			<button type="button" className={styles.side} disabled={summaryDisabled} onClick={onSummary}>
				<svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
					<rect
						x="3"
						y="5"
						width="12"
						height="14"
						rx="2"
						fill="none"
						stroke="currentColor"
						strokeWidth="1.75"
					/>
					<path
						d="M7 3h10a2 2 0 0 1 2 2v12"
						fill="none"
						stroke="currentColor"
						strokeWidth="1.75"
						strokeLinecap="round"
					/>
				</svg>
				<span>
					Resumen
					{/* El año que se resumirá: el filtrado en la línea de tiempo */}
					<span className={styles.stamp}>{summaryYear ?? "Todo"}</span>
				</span>
			</button>
		</nav>
	);
}

export default MapDock;
