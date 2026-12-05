import { useRef, useState } from "react";
import type { CSSProperties, PointerEvent, RefObject } from "react";

export type SheetSnap = "peek" | "half" | "full";

// Solo en el móvil es hoja inferior; en escritorio el panel es lateral y no se arrastra
const MOBILE_QUERY = "(max-width: 640px)";
// Deben coincidir con las alturas de SidePanel.module.css
const HALF_RATIO = 0.62;
const FULL_GAP_PX = 48;
// Hasta moverse esto no es arrastre: un toque en el botón de cerrar sigue siendo un clic
const DRAG_THRESHOLD_PX = 6;
// px/ms: soltar más rápido que esto lleva a la siguiente altura aunque no se haya llegado a la mitad
const FLICK_VELOCITY = 0.5;
// Si el dedo se para antes de soltar, ya no es un lanzamiento
const FLICK_MAX_PAUSE_MS = 100;

interface DragState {
	startY: number;
	startHeight: number;
	lastY: number;
	lastTime: number;
	velocity: number;
	// Altura actual (también en el ref: al soltar, el estado puede no haberse pintado aún)
	height: number;
	dragging: boolean;
}

export interface BottomSheet {
	snap: SheetSnap;
	setSnap: (snap: SheetSnap) => void;
	// Tocar el tirador: asomada → media → completa → media
	cycle: () => void;
	dragging: boolean;
	// Durante el arrastre la altura sigue al dedo; al soltar la vuelve a fijar el CSS (data-snap)
	style: CSSProperties | undefined;
	dragHandlers: {
		onPointerDown: (event: PointerEvent<HTMLElement>) => void;
		onPointerMove: (event: PointerEvent<HTMLElement>) => void;
		onPointerUp: (event: PointerEvent<HTMLElement>) => void;
		onPointerCancel: (event: PointerEvent<HTMLElement>) => void;
	};
}

function snapHeights(peekHeight: number): Record<SheetSnap, number> {
	const viewportHeight = window.innerHeight;
	return {
		peek: peekHeight,
		half: Math.round(viewportHeight * HALF_RATIO),
		full: viewportHeight - FULL_GAP_PX,
	};
}

// Altura a la que va la hoja al soltarla: la siguiente si se lanzó, si no la más cercana
function pickSnap(height: number, velocity: number, peekHeight: number): SheetSnap {
	const heights = Object.entries(snapHeights(peekHeight)) as [SheetSnap, number][];
	if (velocity < -FLICK_VELOCITY) {
		const above = heights.filter(([, snapHeight]) => snapHeight > height);
		if (above.length > 0) {
			return above[0][0];
		}
	}
	if (velocity > FLICK_VELOCITY) {
		const below = heights.filter(([, snapHeight]) => snapHeight < height);
		if (below.length > 0) {
			return below[below.length - 1][0];
		}
	}
	return heights.reduce((closest, current) =>
		Math.abs(current[1] - height) < Math.abs(closest[1] - height) ? current : closest,
	)[0];
}

// sheetRef: la hoja (para leer su altura al empezar a arrastrar).
// peekHeight: altura de la hoja asomada (tirador + cabecera), medida por quien la usa
export function useBottomSheet(
	sheetRef: RefObject<HTMLElement | null>,
	peekHeight: number,
): BottomSheet {
	const dragRef = useRef<DragState | null>(null);
	const [snap, setSnap] = useState<SheetSnap>("half");
	const [dragHeight, setDragHeight] = useState<number | null>(null);

	function onPointerDown(event: PointerEvent<HTMLElement>): void {
		const sheet = sheetRef.current;
		if (!sheet || event.button !== 0 || !window.matchMedia(MOBILE_QUERY).matches) {
			return;
		}
		dragRef.current = {
			startY: event.clientY,
			startHeight: sheet.getBoundingClientRect().height,
			lastY: event.clientY,
			lastTime: event.timeStamp,
			velocity: 0,
			height: sheet.getBoundingClientRect().height,
			dragging: false,
		};
	}

	function onPointerMove(event: PointerEvent<HTMLElement>): void {
		const drag = dragRef.current;
		if (!drag) {
			return;
		}
		const deltaY = event.clientY - drag.startY;
		if (!drag.dragging) {
			if (Math.abs(deltaY) < DRAG_THRESHOLD_PX) {
				return;
			}
			// A partir de aquí el dedo es de la hoja aunque salga de la cabecera
			drag.dragging = true;
			event.currentTarget.setPointerCapture(event.pointerId);
		}
		const elapsed = event.timeStamp - drag.lastTime;
		if (elapsed > 0) {
			drag.velocity = (event.clientY - drag.lastY) / elapsed;
		}
		drag.lastY = event.clientY;
		drag.lastTime = event.timeStamp;
		const { full } = snapHeights(peekHeight);
		drag.height = Math.min(full, Math.max(peekHeight, drag.startHeight - deltaY));
		setDragHeight(drag.height);
	}

	function onPointerUp(event: PointerEvent<HTMLElement>): void {
		const drag = dragRef.current;
		dragRef.current = null;
		if (!drag?.dragging) {
			return;
		}
		const paused = event.timeStamp - drag.lastTime > FLICK_MAX_PAUSE_MS;
		setSnap(pickSnap(drag.height, paused ? 0 : drag.velocity, peekHeight));
		setDragHeight(null);
	}

	function cycle(): void {
		setSnap((current) => (current === "half" ? "full" : "half"));
	}

	return {
		snap,
		setSnap,
		cycle,
		dragging: dragHeight !== null,
		style: dragHeight !== null ? { height: dragHeight } : undefined,
		dragHandlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp },
	};
}
