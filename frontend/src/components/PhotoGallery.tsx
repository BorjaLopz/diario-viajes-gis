import { useState } from "react";
import type { ChangeEvent, JSX } from "react";
import { useVisitPhotos } from "../hooks/useVisitPhotos";
import type { Photo } from "../types/photo";
import buttons from "../styles/buttons.module.css";
import styles from "./PhotoGallery.module.css";
import { useUploadPhotos } from "../hooks/useUploadPhoto";
import { useSetPhotoCover } from "../hooks/useSetPhotoCover";
import PhotoViewer from "./PhotoViewer";

const NO_PHOTOS: Photo[] = [];

function uploadingMessage(count: number): string {
	return count === 1 ? "Subiendo la foto…" : `Subiendo ${count} fotos…`;
}

interface PhotoGalleryProps {
	visitId: number;
}

function PhotoGallery({ visitId }: PhotoGalleryProps): JSX.Element {
	const { data: photos = NO_PHOTOS, error } = useVisitPhotos(visitId);
	const uploadMutation = useUploadPhotos(visitId);
	const setCoverMutation = useSetPhotoCover(visitId);
	// Foto abierta en el visor; null = visor cerrado
	const [viewerIndex, setViewerIndex] = useState<number | null>(null);

	function handleFilesSelected(event: ChangeEvent<HTMLInputElement>): void {
		const files = Array.from(event.target.files ?? []);
		// Vaciar el input permite volver a elegir el mismo archivo más tarde
		event.target.value = "";
		if (files.length > 0) {
			uploadMutation.mutate(files);
		}
	}

	return (
		<div className={styles.gallery}>
			{error && <p className={styles.error}>{error.message}</p>}

			{photos.length > 0 && (
				<ul className={styles.grid}>
					{photos.map((photo, index) => (
						<li key={photo.id} className={styles.item}>
							<button
								type="button"
								className={styles.tile}
								onClick={() => setViewerIndex(index)}
								aria-label={`Ver foto ${index + 1} de ${photos.length}`}
							>
								<img
									src={photo.thumbnailUrl ?? photo.url}
									alt=""
									loading="lazy"
									className={styles.thumbnail}
								/>
								{photo.cover && <span className={styles.coverBadge}>Portada</span>}
							</button>
							{/* Hermano del botón de la miniatura, no dentro: no se pueden anidar botones */}
							{!photo.cover && (
								<button
									type="button"
									className={styles.coverButton}
									onClick={() => setCoverMutation.mutate(photo.id)}
									disabled={setCoverMutation.isPending}
									aria-label="Usar como portada"
									title="Usar como portada"
								>
									<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
										<path
											d="M8 1.8l1.85 3.9 4.25.5-3.15 2.9.85 4.2L8 11.2l-3.8 2.1.85-4.2L1.9 6.2l4.25-.5z"
											fill="none"
											stroke="currentColor"
											strokeWidth="1.4"
											strokeLinejoin="round"
										/>
									</svg>
								</button>
							)}
						</li>
					))}
				</ul>
			)}

			{photos.length > 1 && (
				<p className={styles.hint}>Toca la ☆ de una foto para hacerla portada.</p>
			)}
			{setCoverMutation.isError && <p className={styles.error}>{setCoverMutation.error.message}</p>}

			{/*
			 * accept solo con JPEG y PNG a propósito: así el iPhone convierte sus fotos HEIC a JPEG
			 * antes de entregarlas (con image/* llegarían en HEIC y el backend las rechazaría)
			 */}
			<div className={styles.actions}>
				{/* capture abre directamente la cámara trasera; solo se muestra en pantallas táctiles */}
				<label className={`${buttons.link} ${styles.cameraAction}`}>
					+ Hacer foto
					<input
						type="file"
						accept="image/jpeg,image/png"
						capture="environment"
						className={styles.fileInput}
						disabled={uploadMutation.isPending}
						onChange={handleFilesSelected}
					/>
				</label>
				<label className={buttons.link}>
					<span className={styles.desktopLabel}>+ Añadir fotos</span>
					<span className={styles.touchLabel}>+ Elegir de la galería</span>
					<input
						type="file"
						accept="image/jpeg,image/png"
						multiple
						className={styles.fileInput}
						disabled={uploadMutation.isPending}
						onChange={handleFilesSelected}
					/>
				</label>
			</div>

			<p className={styles.status} aria-live="polite">
				{uploadMutation.isPending && uploadingMessage(uploadMutation.variables.length)}
			</p>

			{uploadMutation.isError && <p className={styles.error}>{uploadMutation.error.message}</p>}

			{viewerIndex !== null && (
				<PhotoViewer
					visitId={visitId}
					photos={photos}
					initialIndex={viewerIndex}
					onClose={() => setViewerIndex(null)}
				/>
			)}
		</div>
	);
}

export default PhotoGallery;
