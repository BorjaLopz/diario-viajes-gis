import { useEffect, useId, useRef } from "react";
import type { JSX } from "react";
import styles from "./ActionMenu.module.css";

export interface MenuAction {
	label: string;
	onSelect: () => void;
	// Acción destructiva: en rojo
	danger?: boolean;
}

interface ActionMenuProps {
	// Nombre accesible del botón ⋯ (p. ej. "Acciones del lugar")
	label: string;
	actions: MenuAction[];
}

// Alto aproximado del menú: si no cabe debajo del botón, se abre hacia arriba
const MENU_SPACE_PX = 140;
const GAP_PX = 6;

/*
 * Botón ⋯ con un menú de acciones. Usa la API popover del navegador: el menú va a la capa
 * superior (no lo recorta el panel aunque la hoja esté casi cerrada) y Escape lo cierra solo.
 * Como en la capa superior no hay "padre" al que pegarse, se coloca junto al botón al abrirse.
 */
function ActionMenu({ label, actions }: ActionMenuProps): JSX.Element {
	const buttonRef = useRef<HTMLButtonElement>(null);
	const menuRef = useRef<HTMLDivElement>(null);
	const menuId = useId();

	useEffect(() => {
		const menu = menuRef.current;
		const button = buttonRef.current;
		if (!menu || !button) {
			return;
		}
		function handleBeforeToggle(event: Event): void {
			if (!menu || !button || (event as ToggleEvent).newState !== "open") {
				return;
			}
			const rect = button.getBoundingClientRect();
			const opensUp = rect.bottom + MENU_SPACE_PX > window.innerHeight;
			menu.style.right = `${window.innerWidth - rect.right}px`;
			menu.style.top = opensUp ? "auto" : `${rect.bottom + GAP_PX}px`;
			menu.style.bottom = opensUp ? `${window.innerHeight - rect.top + GAP_PX}px` : "auto";
		}
		menu.addEventListener("beforetoggle", handleBeforeToggle);
		return () => menu.removeEventListener("beforetoggle", handleBeforeToggle);
	}, []);

	function runAction(action: MenuAction): void {
		menuRef.current?.hidePopover();
		action.onSelect();
	}

	return (
		<>
			<button
				type="button"
				ref={buttonRef}
				className={styles.trigger}
				aria-label={label}
				popoverTarget={menuId}
			>
				<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
					<circle cx="3.5" cy="9" r="1.6" fill="currentColor" />
					<circle cx="9" cy="9" r="1.6" fill="currentColor" />
					<circle cx="14.5" cy="9" r="1.6" fill="currentColor" />
				</svg>
			</button>
			<div
				ref={menuRef}
				id={menuId}
				popover="auto"
				className={styles.menu}
				// Un toque en el fondo (::backdrop) llega al propio menú: lo cierra sin que llegue al mapa
				onClick={(event) => {
					if (event.target === event.currentTarget) {
						event.currentTarget.hidePopover();
					}
				}}
			>
				{actions.map((action) => (
					<button
						key={action.label}
						type="button"
						className={action.danger ? `${styles.item} ${styles.danger}` : styles.item}
						onClick={() => runAction(action)}
					>
						{action.label}
					</button>
				))}
			</div>
		</>
	);
}

export default ActionMenu;
