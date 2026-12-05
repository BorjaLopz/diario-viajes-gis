import type { JSX, ReactNode } from "react";
import type { SearchResult } from "../types/search";
import SearchBox from "./SearchBox";
import UserMenu from "./UserMenu";
import styles from "./MapHeader.module.css";

interface MapHeaderProps {
	onSelectResult: (result: SearchResult) => void;
	onImport: () => void;
	onEditTrips: () => void;
	// Lo que va bajo la barra (los chips de viaje)
	children?: ReactNode;
}

// Cabecera flotante: buscador en píldora con el menú dentro y, debajo, los filtros
function MapHeader({
	onSelectResult,
	onImport,
	onEditTrips,
	children,
}: MapHeaderProps): JSX.Element {
	return (
		<header className={styles.header}>
			<div className={styles.bar}>
				<SearchBox onSelect={onSelectResult} />
				<UserMenu onImport={onImport} onEditTrips={onEditTrips} />
			</div>
			{children}
		</header>
	);
}

export default MapHeader;
