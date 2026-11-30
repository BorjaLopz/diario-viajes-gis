import { useState } from "react";
import type { FormEvent, JSX } from "react";
import { ApiError } from "../api/client";
import { useLogin } from "../hooks/useLogin";
import styles from "./LoginScreen.module.css";

function errorMessage(error: Error): string {
	// 401 y 429 traen su mensaje del backend; el resto (red, 500...) uno genérico
	if (error instanceof ApiError && (error.status === 401 || error.status === 429)) {
		return error.message;
	}
	return "No se ha podido iniciar sesión. Inténtalo de nuevo.";
}

// Pantalla de entrada: la diapositiva de portada del diario
function LoginScreen(): JSX.Element {
	const [username, setUsername] = useState("");
	const [password, setPassword] = useState("");
	const loginMutation = useLogin();

	function handleSubmit(event: FormEvent<HTMLFormElement>): void {
		event.preventDefault();
		loginMutation.mutate({ username: username.trim(), password });
	}

	return (
		<main className={styles.screen}>
			<div className={styles.card}>
				<p className={styles.stamp} aria-hidden="true">
					<span>Diario de viajes</span>
					<span>Kodachrome</span>
				</p>
				<form className={styles.window} onSubmit={handleSubmit}>
					<h1 className={styles.title}>Tu diario de viajes</h1>
					<p className={styles.lead}>Entra para ver tus lugares.</p>

					<label className={styles.field}>
						Usuario
						<input
							type="text"
							name="username"
							autoComplete="username"
							autoCapitalize="none"
							spellCheck={false}
							required
							value={username}
							onChange={(event) => setUsername(event.target.value)}
						/>
					</label>
					<label className={styles.field}>
						Contraseña
						<input
							type="password"
							name="password"
							autoComplete="current-password"
							required
							value={password}
							onChange={(event) => setPassword(event.target.value)}
						/>
					</label>

					{loginMutation.isError && (
						<p className={styles.error} role="alert">
							{errorMessage(loginMutation.error)}
						</p>
					)}

					<button type="submit" className={styles.submit} disabled={loginMutation.isPending}>
						{loginMutation.isPending ? "Entrando..." : "Entrar"}
					</button>
				</form>
			</div>
		</main>
	);
}

export default LoginScreen;
