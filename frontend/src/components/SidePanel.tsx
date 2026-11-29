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
					×
				</button>
			</header>
			{children}
		</aside>
	);
}

export default SidePanel;
