import { useEffect, useRef, useState } from "react";
import type { JSX, KeyboardEvent, MouseEvent, PointerEvent } from "react";
import { useHome } from "../hooks/useHome";
import { useStats } from "../hooks/useStats";
import { buildSlides } from "./wrappedSlides";
import styles from "./Wrapped.module.css";

interface WrappedProps {
	// null = resumen de todo el diario
	year: number | null;
	onClose: () => void;
}

type Direction = "forward" | "backward";

// Gestos sobre la diapositiva: deslizar más que esto en horizontal cambia de diapositiva y
// mantener pulsado más que esto es una pausa (al soltar no avanza)
const SWIPE_MIN_PX = 50;
const HOLD_MIN_MS = 300;

interface PointerStart {
	x: number;
	y: number;
	time: number;
}

// Botones y campos de la diapositiva (buscar la casa...) funcionan sin gestos ni avance
function isInteractive(target: EventTarget): boolean {
	return (target as HTMLElement).closest("button, input, a, label") !== null;
}

/*
 * Resumen tipo "wrapped": pase de diapositivas a pantalla completa. Es un <dialog> modal:
 * el navegador se encarga de atrapar el foco, de Escape y de dejar inerte el mapa de detrás.
 */
function Wrapped({ year, onClose }: WrappedProps): JSX.Element {
	const dialogRef = useRef<HTMLDialogElement>(null);
	const statsQuery = useStats(year);
	const homeQuery = useHome();
	const [index, setIndex] = useState(0);
	const [direction, setDirection] = useState<Direction>("forward");
	// Mientras se mantiene pulsada la diapositiva, el avance automático se para
	const [isHolding, setIsHolding] = useState(false);
	const pointerStartRef = useRef<PointerStart | null>(null);
	// El click que llega tras un deslizamiento o una pausa no debe avanzar
	const ignoreClickRef = useRef(false);

	const slides =
		statsQuery.data && homeQuery.isSuccess ? buildSlides(statsQuery.data, homeQuery.data) : [];
	// Si cambian las diapositivas (p. ej. al guardar la casa aparece "lo más lejos"), no salirse
	const current = Math.min(index, Math.max(slides.length - 1, 0));
	const slide = slides[current];
	const label = year === null ? "Resumen de todo" : `Resumen de ${year}`;

	useEffect(() => {
		const dialog = dialogRef.current;
		dialog?.showModal();
		// El foco va al propio diálogo (no al botón de cerrar, que se vería marcado): las
		// flechas del teclado funcionan desde el primer momento
		dialog?.focus();
	}, []);

	function goTo(next: number): void {
		if (next < 0 || next >= slides.length) {
			return;
		}
		setDirection(next > current ? "forward" : "backward");
		setIndex(next);
	}

	function handlePointerDown(event: PointerEvent<HTMLDivElement>): void {
		if (isInteractive(event.target)) {
			return;
		}
		// Cada gesto empieza limpio: tras deslizar, la diapositiva se vuelve a montar y el click
		// que se iba a ignorar puede no llegar nunca
		ignoreClickRef.current = false;
		pointerStartRef.current = { x: event.clientX, y: event.clientY, time: event.timeStamp };
		setIsHolding(true);
	}

	function handlePointerUp(event: PointerEvent<HTMLDivElement>): void {
		const start = pointerStartRef.current;
		pointerStartRef.current = null;
		setIsHolding(false);
		if (!start) {
			return;
		}
		const dx = event.clientX - start.x;
		const dy = event.clientY - start.y;
		if (Math.abs(dx) > SWIPE_MIN_PX && Math.abs(dx) > Math.abs(dy)) {
			// Como pasar fotos: deslizar hacia la izquierda trae la siguiente
			ignoreClickRef.current = true;
			goTo(dx < 0 ? current + 1 : current - 1);
		} else if (event.timeStamp - start.time > HOLD_MIN_MS) {
			ignoreClickRef.current = true;
		}
	}

	function handlePointerCancel(): void {
		pointerStartRef.current = null;
		setIsHolding(false);
	}

	// Como en las stories: el tercio izquierdo retrocede y el resto avanza
	function handleSlideClick(event: MouseEvent<HTMLDivElement>): void {
		if (ignoreClickRef.current) {
			ignoreClickRef.current = false;
			return;
		}
		if (isInteractive(event.target)) {
			return;
		}
		const bounds = event.currentTarget.getBoundingClientRect();
		const isLeftThird = event.clientX - bounds.left < bounds.width / 3;
		goTo(isLeftThird ? current - 1 : current + 1);
	}

	function handleKeyDown(event: KeyboardEvent<HTMLDialogElement>): void {
		if ((event.target as HTMLElement).closest("input")) {
			return;
		}
		if (event.key === "ArrowRight") {
			goTo(current + 1);
		} else if (event.key === "ArrowLeft") {
			goTo(current - 1);
		}
	}

	const isLast = current === slides.length - 1;

	return (
		<dialog
			ref={dialogRef}
			className={styles.dialog}
			aria-label={label}
			tabIndex={-1}
			// Escape o el botón de cerrar: el dialog se cierra y avisa
			onClose={onClose}
			onKeyDown={handleKeyDown}
			data-paused={isHolding}
		>
			<header className={styles.top}>
				<ol className={styles.progress} aria-hidden="true">
					{slides.map((item, itemIndex) => (
						<li
							key={item.id}
							data-state={itemIndex < current ? "seen" : itemIndex === current ? "current" : "next"}
						>
							{/* El relleno de la diapositiva actual es el temporizador: al terminar su
							    animación (CSS) se avanza. Pausarla en CSS pausa también el avance */}
							{itemIndex === current && (
								<span className={styles.fill} onAnimationEnd={() => goTo(current + 1)} />
							)}
						</li>
					))}
				</ol>
				<button
					type="button"
					className={styles.close}
					aria-label="Cerrar resumen"
					onClick={() => dialogRef.current?.close()}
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
			</header>

			<div className={styles.stage}>
				<button
					type="button"
					className={styles.arrow}
					aria-label="Diapositiva anterior"
					disabled={current === 0}
					onClick={() => goTo(current - 1)}
				>
					<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
						<path
							d="M12.5 4l-6 6 6 6"
							fill="none"
							stroke="currentColor"
							strokeWidth="2"
							strokeLinecap="round"
							strokeLinejoin="round"
						/>
					</svg>
				</button>

				{/* El marco de la diapositiva: fechas estampadas arriba y numeración abajo */}
				<div className={styles.mount}>
					<p className={styles.stamp}>
						<span>Diario de viajes</span>
						<span>{year ?? "Todo"}</span>
					</p>
					{slide ? (
						<div
							// key: cada diapositiva se monta de nuevo y repite su entrada y sus contadores
							key={slide.id}
							className={styles.window}
							data-tone={slide.tone}
							data-direction={direction}
							role="group"
							aria-roledescription="diapositiva"
							aria-label={`${current + 1} de ${slides.length}`}
							onClick={handleSlideClick}
							onPointerDown={handlePointerDown}
							onPointerUp={handlePointerUp}
							onPointerCancel={handlePointerCancel}
						>
							<div className={styles.content}>{slide.content}</div>
						</div>
					) : (
						<div className={styles.window} data-tone="ink">
							<div className={styles.content}>
								<p className={styles.text} role={statsQuery.error ? "alert" : undefined}>
									{statsQuery.error || homeQuery.error
										? "No se ha podido preparar el resumen. Inténtalo de nuevo."
										: "Revelando tus diapositivas..."}
								</p>
							</div>
						</div>
					)}
					<p className={styles.stamp}>
						<span>
							{slide
								? `${String(current + 1).padStart(2, "0")} / ${String(slides.length).padStart(2, "0")}`
								: "—"}
						</span>
						{isLast && slide ? (
							<button
								type="button"
								className={styles.done}
								onClick={() => dialogRef.current?.close()}
							>
								Volver al mapa
							</button>
						) : (
							<span>{slide ? (isHolding ? "En pausa" : "Mantén para pausar") : ""}</span>
						)}
					</p>
				</div>

				<button
					type="button"
					className={styles.arrow}
					aria-label="Diapositiva siguiente"
					disabled={isLast || !slide}
					onClick={() => goTo(current + 1)}
				>
					<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
						<path
							d="M7.5 4l6 6-6 6"
							fill="none"
							stroke="currentColor"
							strokeWidth="2"
							strokeLinecap="round"
							strokeLinejoin="round"
						/>
					</svg>
				</button>
			</div>
		</dialog>
	);
}

export default Wrapped;
