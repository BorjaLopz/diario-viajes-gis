import { useEffect, useState } from "react";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

// Cuenta de 0 a target con frenada final (ease-out cúbico). Con movimiento reducido,
// devuelve target directamente
export function useCountUp(target: number, durationMs = 900): number {
	const [value, setValue] = useState(0);
	const reducedMotion = window.matchMedia(REDUCED_MOTION).matches;

	useEffect(() => {
		if (reducedMotion) {
			return;
		}
		const start = performance.now();
		let frame = 0;
		const tick = (now: number): void => {
			const progress = Math.min(1, (now - start) / durationMs);
			setValue(target * (1 - Math.pow(1 - progress, 3)));
			if (progress < 1) {
				frame = requestAnimationFrame(tick);
			}
		};
		frame = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(frame);
	}, [target, durationMs, reducedMotion]);

	return reducedMotion ? target : value;
}
