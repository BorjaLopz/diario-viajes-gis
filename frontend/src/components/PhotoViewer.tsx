import { useEffect, useRef, useState } from "react";
import type { JSX, KeyboardEvent, MouseEvent } from "react";
import { useDeletePhoto } from "../hooks/useDeletePhoto";
import { useSetPhotoCover } from "../hooks/useSetPhotoCover";
import type { Photo } from "../types/photo";
import styles from "./PhotoViewer.module.css";

interface PhotoViewerProps {
	visitId: number;
	photos: Photo[];
	initialIndex: number;
	onClose: () => void;
}

// Visor a pantalla completa con <dialog> nativo: trae gratis el foco atrapado,
// el cierre con Escape y el fondo (::backdrop)
function PhotoViewer({
	visitId,
	photos,
	initialIndex,
	onClose,
}: PhotoViewerProps): JSX.Element | null {
	const dialogRef = useRef<HTMLDialogElement>(null);
	const [index, setIndex] = useState(initialIndex);
	// Se guarda el id y no un booleano: al cambiar de foto, la confirmación deja de aplicar sola
	const [confirmingDeleteId, setConfirmingDeleteId] = useState<number | null>(null);
	// Id de la foto cuya vista previa ya se ha descargado; mientras no coincide, se ve la miniatura
	const [loadedPreviewId, setLoadedPreviewId] = useState<number | null>(null);
	const setCoverMutation = useSetPhotoCover(visitId);
	const deleteMutation = useDeletePhoto(visitId);

	useEffect(() => {
		const dialog = dialogRef.current;
		// En StrictMode el efecto se ejecuta dos veces: showModal() en un dialog abierto lanza error
		if (dialog && !dialog.open) {
			dialog.showModal();
		}
	}, []);

	// Precarga la anterior y la siguiente: al pasar de foto ya están en la caché del navegador
	useEffect(() => {
		if (photos.length < 2) {
			return;
		}
		const current = Math.min(index, photos.length - 1);
		for (const offset of [1, -1]) {
			const neighbour = photos[(current + offset + photos.length) % photos.length];
			new Image().src = neighbour.previewUrl;
		}
	}, [photos, index]);

	if (photos.length === 0) {
		return null;
	}

	// Tras borrar la última foto de la lista, el índice puede quedarse fuera de rango
	const currentIndex = Math.min(index, photos.length - 1);
	const photo = photos[currentIndex];
	const hasSeveral = photos.length > 1;
	const isConfirmingDelete = confirmingDeleteId === photo.id;
	const isPreviewLoaded = loadedPreviewId === photo.id;

	function goTo(newIndex: number): void {
		// Circular: después de la última vuelve a la primera
		setIndex((newIndex + photos.length) % photos.length);
		setCoverMutation.reset();
		deleteMutation.reset();
	}

	function handleKeyDown(event: KeyboardEvent<HTMLDialogElement>): void {
		if (!hasSeveral) {
			return;
		}
		if (event.key === "ArrowLeft") {
			goTo(currentIndex - 1);
		} else if (event.key === "ArrowRight") {
			goTo(currentIndex + 1);
		}
	}

	// Un clic fuera de la foto y los controles (en el propio dialog) cierra el visor
	function handleClick(event: MouseEvent<HTMLDialogElement>): void {
		if (event.target === event.currentTarget) {
			onClose();
		}
	}

	function handleDelete(): void {
		deleteMutation.mutate(photo.id, {
			onSuccess: () => {
				setConfirmingDeleteId(null);
				// photos es la lista de antes de borrar: si solo quedaba esta, no hay nada que ver
				if (photos.length <= 1) {
					onClose();
				}
			},
		});
	}

	const error = setCoverMutation.error ?? deleteMutation.error;

	return (
		<dialog
			ref={dialogRef}
			className={styles.viewer}
			aria-label="Visor de fotos"
			onClose={onClose}
			onKeyDown={handleKeyDown}
			onClick={handleClick}
		>
			<header className={styles.topBar}>
				<span className={styles.counter}>
					{currentIndex + 1} / {photos.length}
				</span>
				<button type="button" className={styles.iconButton} onClick={onClose} aria-label="Cerrar">
					<svg width="20" height="20" viewBox="0 0 18 18" aria-hidden="true">
						<path
							d="M4 4l10 10M14 4L4 14"
							stroke="currentColor"
							strokeWidth="1.75"
							strokeLinecap="round"
						/>
					</svg>
				</button>
			</header>

			<figure className={styles.stage}>
				{/* La miniatura (ya en caché por la galería) ocupa el sitio mientras llega la vista previa */}
				{!isPreviewLoaded && photo.thumbnailUrl && (
					<img
						key={`placeholder-${photo.id}`}
						src={photo.thumbnailUrl}
						alt=""
						className={styles.placeholder}
					/>
				)}
				<img
					key={photo.id}
					src={photo.previewUrl}
					alt={photo.caption ?? photo.originalFilename ?? "Foto de la visita"}
					className={isPreviewLoaded ? styles.image : `${styles.image} ${styles.loading}`}
					onLoad={() => setLoadedPreviewId(photo.id)}
				/>
				{hasSeveral && (
					<>
						<button
							type="button"
							className={`${styles.iconButton} ${styles.prev}`}
							onClick={() => goTo(currentIndex - 1)}
							aria-label="Foto anterior"
						>
							<svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
								<path
									d="M14 4l-7 7 7 7"
									fill="none"
									stroke="currentColor"
									strokeWidth="1.75"
									strokeLinecap="round"
									strokeLinejoin="round"
								/>
							</svg>
						</button>
						<button
							type="button"
							className={`${styles.iconButton} ${styles.next}`}
							onClick={() => goTo(currentIndex + 1)}
							aria-label="Foto siguiente"
						>
							<svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
								<path
									d="M8 4l7 7-7 7"
									fill="none"
									stroke="currentColor"
									strokeWidth="1.75"
									strokeLinecap="round"
									strokeLinejoin="round"
								/>
							</svg>
						</button>
					</>
				)}
			</figure>

			<footer className={styles.bottomBar}>
				{isConfirmingDelete ? (
					<>
						<span className={styles.question}>¿Borrar esta foto?</span>
						<button
							type="button"
							className={styles.dangerButton}
							onClick={handleDelete}
							disabled={deleteMutation.isPending}
						>
							{deleteMutation.isPending ? "Borrando…" : "Sí, borrar"}
						</button>
						<button
							type="button"
							className={styles.button}
							onClick={() => setConfirmingDeleteId(null)}
						>
							Cancelar
						</button>
					</>
				) : (
					<>
						{photo.cover ? (
							<span className={styles.coverStamp}>Portada</span>
						) : (
							<button
								type="button"
								className={styles.button}
								onClick={() => setCoverMutation.mutate(photo.id)}
								disabled={setCoverMutation.isPending}
							>
								{setCoverMutation.isPending ? "Guardando…" : "Usar como portada"}
							</button>
						)}
						<a
							className={`${styles.button} ${styles.linkButton}`}
							href={photo.url}
							target="_blank"
							rel="noopener"
						>
							Ver original
						</a>
						<button
							type="button"
							className={styles.quietDanger}
							onClick={() => setConfirmingDeleteId(photo.id)}
						>
							Borrar
						</button>
					</>
				)}
				{error && <p className={styles.error}>{error.message}</p>}
			</footer>
		</dialog>
	);
}

export default PhotoViewer;
