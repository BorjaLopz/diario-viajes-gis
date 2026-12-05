import { useCallback, useState } from "react";

/*
 * Preferencia de este navegador guardada en localStorage (tema, estilo del mapa...). Si no hay
 * almacenamiento (modo privado), funciona igual pero no se recuerda.
 */
export function readPreference<T extends string>(
	key: string,
	allowed: readonly T[],
	fallback: T,
): T {
	try {
		const value = localStorage.getItem(key);
		return allowed.find((option) => option === value) ?? fallback;
	} catch {
		return fallback;
	}
}

export function useStoredPreference<T extends string>(
	key: string,
	allowed: readonly T[],
	fallback: T,
): [T, (value: T) => void] {
	const [value, setValue] = useState<T>(() => readPreference(key, allowed, fallback));
	const update = useCallback(
		(next: T) => {
			setValue(next);
			try {
				localStorage.setItem(key, next);
			} catch {
				// Sin almacenamiento: vale para esta visita
			}
		},
		[key],
	);
	return [value, update];
}
