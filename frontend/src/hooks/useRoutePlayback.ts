import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { buildRouteTimeline, frameAt } from "../map/routeTimeline";
import type { RouteFrame } from "../map/routeTimeline";

export interface RoutePlayback {
	// Última parada alcanzada (la de la fecha que se muestra)
	index: number;
	playing: boolean;
	finished: boolean;
	// Pausa / sigue; si ya terminó, vuelve a empezar
	toggle: () => void;
}

/*
 * Reloj de la ruta. segmentWeights: lo que pesa cada tramo (un vuelo largo dura más que cruzar
 * la ciudad). Cada fotograma llama a onFrame con la fase en curso (para mover el mapa sin pasar
 * por React); el estado solo cambia al llegar a una parada nueva.
 */
export function useRoutePlayback(
	segmentWeights: number[],
	onFrame: (frame: RouteFrame) => void,
): RoutePlayback {
	const lastStop = segmentWeights.length;
	const timeline = useMemo(() => buildRouteTimeline(segmentWeights), [segmentWeights]);
	const [index, setIndex] = useState(0);
	const [playing, setPlaying] = useState(lastStop > 0);
	const elapsedRef = useRef(0);
	const onFrameRef = useRef(onFrame);
	useEffect(() => {
		onFrameRef.current = onFrame;
	});

	useEffect(() => {
		onFrameRef.current(frameAt(timeline, elapsedRef.current));
		if (!playing) {
			return;
		}
		let animationFrame = 0;
		let previous: number | null = null;
		const tick = (now: number): void => {
			if (previous !== null) {
				elapsedRef.current = Math.min(elapsedRef.current + now - previous, timeline.totalMs);
			}
			previous = now;
			const frame = frameAt(timeline, elapsedRef.current);
			onFrameRef.current(frame);
			// Mismo valor que antes = React no vuelve a pintar
			setIndex(frame.segment);
			if (elapsedRef.current >= timeline.totalMs) {
				setPlaying(false);
				return;
			}
			animationFrame = requestAnimationFrame(tick);
		};
		animationFrame = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(animationFrame);
	}, [playing, timeline]);

	const finished = !playing && lastStop > 0 && index === lastStop;
	const toggle = useCallback(() => {
		if (finished) {
			elapsedRef.current = 0;
			setIndex(0);
		}
		setPlaying((current) => finished || !current);
	}, [finished]);

	return { index, playing, finished, toggle };
}
