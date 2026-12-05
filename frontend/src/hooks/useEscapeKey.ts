import { useEffect } from "react";

// Mientras active sea true, Escape llama a onEscape (menús y desplegables propios)
export function useEscapeKey(active: boolean, onEscape: () => void): void {
	useEffect(() => {
		if (!active) {
			return;
		}
		function handleKeyDown(event: KeyboardEvent): void {
			if (event.key === "Escape") {
				onEscape();
			}
		}
		document.addEventListener("keydown", handleKeyDown);
		return () => document.removeEventListener("keydown", handleKeyDown);
	}, [active, onEscape]);
}
