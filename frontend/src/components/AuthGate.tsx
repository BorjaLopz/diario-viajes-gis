import type { JSX, ReactNode } from "react";
import { useCurrentUser } from "../hooks/useCurrentUser";
import LoginScreen from "./LoginScreen";
import styles from "./LoginScreen.module.css";

interface AuthGateProps {
	children: ReactNode;
}

// Solo deja ver la app con sesión iniciada; si no, muestra el login
function AuthGate({ children }: AuthGateProps): JSX.Element {
	const { data: user, isPending, isError, refetch } = useCurrentUser();

	if (isPending) {
		return <div className={styles.screen} aria-busy="true" />;
	}
	if (isError) {
		return (
			<div className={styles.screen}>
				<div className={styles.card} role="alert">
					<h1 className={styles.title}>No se puede conectar</h1>
					<p className={styles.lead}>
						El servidor no responde. Puede que esté apagado o reiniciándose.
					</p>
					<button type="button" className={styles.submit} onClick={() => void refetch()}>
						Reintentar
					</button>
				</div>
			</div>
		);
	}
	if (user === null) {
		return <LoginScreen />;
	}
	return <>{children}</>;
}

export default AuthGate;
