import { useState } from "react";
import type { ChangeEvent, JSX } from "react";
import { parseGoogleTimeline, TimelineFormatError } from "../timeline/googleTimeline";
import type { TimelineImport } from "../timeline/googleTimeline";
import { usePlaces } from "../hooks/usePlaces";
import { useTrips } from "../hooks/useTrips";
import type { Coordinates } from "../types/geo";
import type { TripImportResponse } from "../types/trip";
import ImportHomeSuggestion from "./ImportHomeSuggestion";
import SidePanel from "./SidePanel";
import TripImportReview from "./TripImportReview";
import buttons from "../styles/buttons.module.css";
import styles from "./ImportPanel.module.css";

type ImportStep =
	| { kind: "pick"; error: string | null }
	| { kind: "reading" }
	| { kind: "review"; data: TimelineImport }
	| { kind: "done"; result: TripImportResponse; home: Coordinates | null };

interface ImportPanelProps {
	onClose: () => void;
	onShowOnMap: (point: Coordinates) => void;
}

// Importación de viajes desde la Cronología de Google Maps: elegir archivo, revisar e importar
function ImportPanel({ onClose, onShowOnMap }: ImportPanelProps): JSX.Element {
	const [step, setStep] = useState<ImportStep>({ kind: "pick", error: null });
	const placesQuery = usePlaces();
	const tripsQuery = useTrips();

	async function handleFile(event: ChangeEvent<HTMLInputElement>): Promise<void> {
		const file = event.target.files?.[0];
		// Vaciar el input permite volver a elegir el mismo archivo tras un error
		event.target.value = "";
		if (!file) {
			return;
		}
		setStep({ kind: "reading" });
		try {
			const data = parseGoogleTimeline(JSON.parse(await file.text()));
			setStep(
				data.trips.length > 0
					? { kind: "review", data }
					: { kind: "pick", error: "El archivo no tiene viajes detectados por Google." },
			);
		} catch (error) {
			const message =
				error instanceof TimelineFormatError
					? error.message
					: "No se ha podido leer el archivo. ¿Es el JSON que exporta Google Maps?";
			setStep({ kind: "pick", error: message });
		}
	}

	// La revisión necesita lugares y viajes ya guardados para detectar duplicados
	const places = placesQuery.data;
	const existingTrips = tripsQuery.data;
	const dataError = placesQuery.error ?? tripsQuery.error;

	return (
		<SidePanel
			title="Importar viajes"
			subtitle="Desde la Cronología de Google Maps"
			onClose={onClose}
		>
			{step.kind === "pick" && (
				<div className={styles.intro}>
					<p>
						Exporta la Cronología desde el móvil (Ajustes → Ubicación → Servicios de ubicación →
						Cronología → Exportar) y elige aquí el archivo <code>.json</code>.
					</p>
					<p className={styles.privacy}>
						El archivo se lee en este navegador y no se sube: solo se guardan los viajes que
						confirmes.
					</p>
					<label className={styles.fileButton}>
						<input type="file" accept=".json,application/json" onChange={handleFile} />
						Elegir archivo
					</label>
					{step.error && (
						<p className={styles.error} role="alert">
							{step.error}
						</p>
					)}
				</div>
			)}

			{step.kind === "reading" && <p className={styles.message}>Leyendo el archivo...</p>}

			{step.kind === "review" &&
				(dataError ? (
					<p className={styles.error} role="alert">
						{dataError.message}
					</p>
				) : !places || !existingTrips ? (
					<p className={styles.message}>Cargando tus lugares...</p>
				) : (
					<TripImportReview
						data={step.data}
						places={places}
						existingTrips={existingTrips}
						onShowOnMap={onShowOnMap}
						onImported={(result) => setStep({ kind: "done", result, home: step.data.home })}
					/>
				))}

			{step.kind === "done" && (
				<div className={styles.intro}>
					<p className={styles.summary}>
						Importados {step.result.tripsCreated} viajes con {step.result.visitsCreated} visitas
						{step.result.placesCreated > 0 && <> y {step.result.placesCreated} lugares nuevos</>}.
					</p>
					{step.home && <ImportHomeSuggestion home={step.home} />}
					<button type="button" className={buttons.link} onClick={onClose}>
						Ver el mapa
					</button>
				</div>
			)}
		</SidePanel>
	);
}

export default ImportPanel;
