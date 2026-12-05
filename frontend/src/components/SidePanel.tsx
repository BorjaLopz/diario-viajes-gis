import { useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties, JSX, ReactNode } from "react";
import { useBottomSheet } from "../hooks/useBottomSheet";
import styles from "./SidePanel.module.css";

interface SidePanelProps {
	title: string;
	subtitle?: string;
	// Junto al título (p. ej. la estrella de favorito)
	titleAccessory?: ReactNode;
	// Botones de la cabecera, antes de cerrar (p. ej. el menú ⋯)
	actions?: ReactNode;
	onClose: () => void;
	children: ReactNode;
}

// Panel lateral en escritorio; en el móvil, hoja inferior que se arrastra entre tres alturas
function SidePanel({
	title,
	subtitle,
	titleAccessory,
	actions,
	onClose,
	children,
}: SidePanelProps): JSX.Element {
	const sheetRef = useRef<HTMLElement>(null);
	const gripRef = useRef<HTMLDivElement>(null);
	const [peekHeight, setPeekHeight] = useState(0);
	const sheet = useBottomSheet(sheetRef, peekHeight);

	// La hoja asomada enseña el tirador y la cabecera: su alto depende del título (puede ocupar dos líneas)
	useLayoutEffect(() => {
		const grip = gripRef.current;
		if (!grip) {
			return;
		}
		const observer = new ResizeObserver(() => setPeekHeight(grip.offsetHeight));
		observer.observe(grip);
		return () => observer.disconnect();
	}, []);

	return (
		<aside
			className={styles.panel}
			ref={sheetRef}
			data-snap={sheet.snap}
			data-dragging={sheet.dragging}
			style={{ "--sheet-peek": `${peekHeight}px`, ...sheet.style } as CSSProperties}
		>
			{/* Zona de arrastre: solo tirador y cabecera, para no romper el scroll del contenido */}
			<div className={styles.grip} ref={gripRef} {...sheet.dragHandlers}>
				<button
					type="button"
					className={styles.handle}
					aria-label={sheet.snap === "full" ? "Reducir panel" : "Ampliar panel"}
					onClick={sheet.cycle}
				/>
				<header className={styles.header}>
					<div>
						<h2 className={styles.title}>
							{title}
							{titleAccessory}
						</h2>
						{subtitle && <p className={styles.subtitle}>{subtitle}</p>}
					</div>
					<div className={styles.headerActions}>
						{actions}
						<button
							type="button"
							className={styles.closeButton}
							onClick={onClose}
							aria-label="Cerrar"
						>
							<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
								<path
									d="M4 4l10 10M14 4L4 14"
									stroke="currentColor"
									strokeWidth="1.75"
									strokeLinecap="round"
								/>
							</svg>
						</button>
					</div>
				</header>
			</div>
			{/* Solo hace scroll el contenido. Si se escribe con la hoja asomada, se sube para verlo */}
			<div
				className={styles.body}
				onFocus={() => {
					if (sheet.snap === "peek") {
						sheet.setSnap("half");
					}
				}}
			>
				{children}
			</div>
		</aside>
	);
}

export default SidePanel;
