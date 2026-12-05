import { useCallback, useRef, useState } from "react";

export interface UserLocation {
	latitude: number;
	longitude: number;
	// Radio de incertidumbre en metros (lo que da el navegador)
	accuracy: number;
}

export type GeolocationErrorReason = "denied" | "unavailable" | "timeout" | "unsupported";

export type GeolocationState =
	| { status: "idle" }
	| { status: "locating" }
	| { status: "located"; location: UserLocation }
	| { status: "error"; reason: GeolocationErrorReason };

// enableHighAccuracy pide el GPS y no solo la wifi; vale una posición de hace menos de 30 s
const POSITION_OPTIONS: PositionOptions = {
	enableHighAccuracy: true,
	timeout: 15_000,
	maximumAge: 30_000,
};

function errorReason(error: GeolocationPositionError): GeolocationErrorReason {
	switch (error.code) {
		case error.PERMISSION_DENIED:
			return "denied";
		case error.TIMEOUT:
			return "timeout";
		default:
			return "unavailable";
	}
}

interface UseGeolocation {
	state: GeolocationState;
	locate: () => void;
	reset: () => void;
}

// Una sola lectura por petición (sin seguimiento continuo: gasta menos batería)
export function useGeolocation(): UseGeolocation {
	const [state, setState] = useState<GeolocationState>({ status: "idle" });
	// Si se cierra o se vuelve a pedir antes de que llegue la respuesta, la antigua se descarta
	const requestIdRef = useRef(0);

	const locate = useCallback(() => {
		if (!("geolocation" in navigator)) {
			setState({ status: "error", reason: "unsupported" });
			return;
		}
		const requestId = ++requestIdRef.current;
		setState({ status: "locating" });
		navigator.geolocation.getCurrentPosition(
			(position) => {
				if (requestId !== requestIdRef.current) {
					return;
				}
				const { latitude, longitude, accuracy } = position.coords;
				setState({ status: "located", location: { latitude, longitude, accuracy } });
			},
			(error) => {
				if (requestId !== requestIdRef.current) {
					return;
				}
				setState({ status: "error", reason: errorReason(error) });
			},
			POSITION_OPTIONS,
		);
	}, []);

	const reset = useCallback(() => {
		requestIdRef.current++;
		setState({ status: "idle" });
	}, []);

	return { state, locate, reset };
}
