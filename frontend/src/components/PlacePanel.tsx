import { useState } from "react";
import type { JSX } from "react";
import type { Place } from "../types/place";
import SidePanel from "./SidePanel";
import VisitForm from "./VisitForm";
import VisitList from "./VisitList";
import styles from "./PlacePanel.module.css";

const COUNTRY_NAMES = new Intl.DisplayNames(["es"], { type: "region" });

interface PlacePanelProps {
	place: Place;
	onClose: () => void;
	onEdit: () => void;
}

function PlacePanel({ place, onClose, onEdit }: PlacePanelProps): JSX.Element {
	const [isAddingVisit, setIsAddingVisit] = useState(false);

	const country = COUNTRY_NAMES.of(place.countryCode) ?? place.countryCode;
	const location = place.city ? `${place.city}, ${country}` : country;

	return (
		<SidePanel title={place.name} subtitle={location} onClose={onClose}>
			{(place.favorite || place.wishlist) && (
				<div className={styles.badges}>
					{place.favorite && <span className={styles.badge}>Favorito</span>}
					{place.wishlist && <span className={styles.badge}>Wishlist</span>}
				</div>
			)}

			{place.notes && <p className={styles.notes}>{place.notes}</p>}

			<div className={styles.placeActions}>
				<button type="button" className={styles.linkButton} onClick={onEdit}>
					Editar
				</button>
			</div>

			<div className={styles.sectionHeader}>
				<h3 className={styles.sectionTitle}>Visitas</h3>
				{!isAddingVisit && (
					<button
						type="button"
						className={styles.linkButton}
						onClick={() => setIsAddingVisit(true)}
					>
						+ Añadir visita
					</button>
				)}
			</div>

			{isAddingVisit && <VisitForm placeId={place.id} onDone={() => setIsAddingVisit(false)} />}

			<VisitList placeId={place.id} />
		</SidePanel>
	);
}

export default PlacePanel;
