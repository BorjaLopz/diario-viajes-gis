import { useEffect, useState } from "react";

// Devuelve el valor solo cuando lleva delayMs sin cambiar
export function useDebouncedValue<T>(value: T, delayMs: number): T {
	const [debouncedValue, setDebouncedValue] = useState(value);

	useEffect(() => {
		const timeoutId = setTimeout(() => setDebouncedValue(value), delayMs);
		return () => clearTimeout(timeoutId);
	}, [value, delayMs]);

	return debouncedValue;
}
