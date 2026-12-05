/*
 * Coreografía de la ruta: qué pasa en cada momento. Por cada tramo A → B:
 *   hold   → parada en A: cámara cerca, se lee su fecha (en el primero, "intro": se baja desde la
 *            vista de la ruta entera hasta A)
 *   frame  → la cámara se aleja hasta ver A y B, y aparece la ruta del tramo (punteada)
 *   travel → el punto recorre el tramo; al final, la cámara se acerca a B y aterriza con él
 * Antes de todo, "overview" (la ruta entera); después, "end" (la última parada y, al terminar,
 * otra vez la ruta entera).
 */
export type RoutePhase = "overview" | "intro" | "hold" | "frame" | "travel" | "end";

export interface RouteFrame {
	// Tramo en curso = última parada alcanzada
	segment: number;
	phase: RoutePhase;
	// Parte de la fase transcurrida (0 a 1)
	t: number;
}

interface TimedPhase {
	segment: number;
	phase: RoutePhase;
	start: number;
	duration: number;
}

export interface RouteTimeline {
	phases: TimedPhase[];
	totalMs: number;
}

const OVERVIEW_MS = 1400;
const INTRO_MS = 1300;
const HOLD_MS = 700;
const END_MS = 1200;
// Alejarse cuesta más cuanto más lejos está el destino (peso del tramo, ver RoutePlayer)
const FRAME_BASE_MS = 650;
const FRAME_PER_WEIGHT_MS = 300;
const TRAVEL_PER_WEIGHT_MS = 1300;
// Con muchas paradas todo va más deprisa (como mucho, al doble), para que un año largo no dure
// una eternidad
const FULL_SPEED_SEGMENTS = 30;
const MIN_SLOWDOWN = 0.5;

export function buildRouteTimeline(segmentWeights: number[]): RouteTimeline {
	const scale = Math.min(
		Math.max(FULL_SPEED_SEGMENTS / Math.max(segmentWeights.length, 1), MIN_SLOWDOWN),
		1,
	);
	const phases: TimedPhase[] = [];
	let time = 0;
	const push = (segment: number, phase: RoutePhase, duration: number): void => {
		phases.push({ segment, phase, start: time, duration });
		time += duration;
	};
	push(0, "overview", OVERVIEW_MS);
	segmentWeights.forEach((weight, segment) => {
		push(segment, segment === 0 ? "intro" : "hold", (segment === 0 ? INTRO_MS : HOLD_MS) * scale);
		push(segment, "frame", (FRAME_BASE_MS + FRAME_PER_WEIGHT_MS * (weight - 1)) * scale);
		push(segment, "travel", TRAVEL_PER_WEIGHT_MS * weight * scale);
	});
	push(segmentWeights.length, "end", END_MS);
	return { phases, totalMs: time };
}

// Fase y punto de la fase en este instante (búsqueda binaria: con 400 paradas hay ~1200 fases)
export function frameAt({ phases, totalMs }: RouteTimeline, elapsed: number): RouteFrame {
	if (elapsed >= totalMs) {
		const last = phases[phases.length - 1];
		return { segment: last.segment, phase: last.phase, t: 1 };
	}
	let low = 0;
	let high = phases.length - 1;
	while (low < high) {
		const middle = Math.ceil((low + high) / 2);
		if (phases[middle].start <= elapsed) {
			low = middle;
		} else {
			high = middle - 1;
		}
	}
	const current = phases[low];
	return {
		segment: current.segment,
		phase: current.phase,
		t: Math.min(Math.max((elapsed - current.start) / current.duration, 0), 1),
	};
}
