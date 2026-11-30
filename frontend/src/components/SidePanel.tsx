import type { JSX, ReactNode } from "react";
import styles from "./SidePanel.module.css";

interface SidePanelProps {
	title: string;
	subtitle?: string;
	onClose: () => void;
	children: ReactNode;
}

function SidePanel({ title, subtitle, onClose, children }: SidePanelProps): JSX.Element {
	return (
		<aside className={styles.panel}>
			<header className={styles.header}>
				<div>
					<h2 className={styles.title}>{title}</h2>
					{subtitle && <p className={styles.subtitle}>{subtitle}</p>}
				</div>
				<button type="button" className={styles.closeButton} onClick={onClose} aria-label="Cerrar">
					<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
						<path
							d="M4 4l10 10M14 4L4 14"
							stroke="currentColor"
							strokeWidth="1.75"
							strokeLinecap="round"
						/>
					</svg>
				</button>
			</header>
			{/* Solo hace scroll el contenido; la cabecera queda fija */}
			<div className={styles.body}>{children}</div>
		</aside>
	);
}

export default SidePanel;
