import { useCallback, useId, useRef, useState } from "react";
import type { JSX } from "react";
import { isPasskeySupported } from "../api/passkeys";
import { useCurrentUser } from "../hooks/useCurrentUser";
import { useEscapeKey } from "../hooks/useEscapeKey";
import { useLogout } from "../hooks/useLogout";
import { useRegisterPasskey } from "../hooks/usePasskeys";
import { useTheme } from "../hooks/useTheme";
import styles from "./UserMenu.module.css";

interface UserMenuProps {
	onImport: () => void;
	onEditTrips: () => void;
}

// Botón redondo con la inicial del usuario; abre las acciones que no son del día a día
function UserMenu({ onImport, onEditTrips }: UserMenuProps): JSX.Element {
	const [isOpen, setIsOpen] = useState(false);
	const buttonRef = useRef<HTMLButtonElement>(null);
	const menuId = useId();
	const { data: user } = useCurrentUser();
	const logoutMutation = useLogout();
	const passkeyMutation = useRegisterPasskey();
	const [theme, setTheme] = useTheme();
	const initial = user?.username.charAt(0).toUpperCase() ?? "";

	// Escape cierra y devuelve el foco al botón. Pulsar fuera lo resuelve el fondo (abajo)
	const closeMenu = useCallback(() => {
		setIsOpen(false);
		buttonRef.current?.focus();
	}, []);
	useEscapeKey(isOpen, closeMenu);

	function runAndClose(action: () => void): void {
		setIsOpen(false);
		action();
	}

	return (
		<div className={styles.container}>
			<button
				type="button"
				ref={buttonRef}
				className={styles.avatar}
				aria-label="Menú"
				aria-expanded={isOpen}
				aria-controls={menuId}
				onClick={() => setIsOpen((open) => !open)}
			>
				{initial}
			</button>

			{/* Fondo invisible: el toque que cierra el menú no llega al mapa (no abre un alta) */}
			{isOpen && <div className={styles.backdrop} onClick={() => setIsOpen(false)} />}
			{isOpen && (
				<div className={styles.menu} id={menuId}>
					<button type="button" className={styles.item} onClick={() => runAndClose(onImport)}>
						Importar viajes
					</button>
					<button type="button" className={styles.item} onClick={() => runAndClose(onEditTrips)}>
						Editar viajes
					</button>
					{/* El menú se queda abierto: el cambio se ve al momento */}
					<button
						type="button"
						className={styles.item}
						onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
					>
						{theme === "dark" ? "Tema claro" : "Tema oscuro"}
					</button>
					{/* El menú se queda abierto: el resultado se ve aquí mismo */}
					{isPasskeySupported() && (
						<button
							type="button"
							className={styles.item}
							disabled={passkeyMutation.isPending || passkeyMutation.isSuccess}
							onClick={() => passkeyMutation.mutate()}
						>
							{passkeyMutation.isPending
								? "Activando huella..."
								: passkeyMutation.isSuccess
									? "Huella activada ✓"
									: "Entrar con huella en este dispositivo"}
						</button>
					)}
					{passkeyMutation.isError && (
						<p className={styles.status} role="alert">
							{passkeyMutation.error.name === "PasskeyError"
								? passkeyMutation.error.message
								: "No se ha podido activar la huella."}
						</p>
					)}
					<button
						type="button"
						className={`${styles.item} ${styles.logout}`}
						disabled={logoutMutation.isPending}
						onClick={() => logoutMutation.mutate()}
					>
						Cerrar sesión
					</button>
				</div>
			)}
		</div>
	);
}

export default UserMenu;
