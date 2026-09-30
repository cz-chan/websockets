/*
aquí es donde va a estar todo el contenido relacionado con la conexión de websockets
en react se usa la 'context api' para manejar el estado global ya que en este caso quiero que todas
las páginas escuchen los WS pero tb puedes hacerlo por archivo

(puede venir útil para crear un btn de corazón en mi blog...)
*/

import { createContext, ReactNode, useEffect, useState } from "react";

type WSConnectionStatus = "connecting" | "connected" | "disconnected" | "error";

interface WSContextState {
	status: WSConnectionStatus;
}

export const WebsocketContext = createContext({} as WSContextState);

interface Props {
	children: ReactNode;
	url: string;
}

// provider
export const WebSocketProvider = ({ children, url }: Props) => {
	const [status, setStatus] = useState<WSConnectionStatus>("connecting");

	// tengo que crear la cadena de conexión como se haría en el backend para conectarme al ws
	const [socket, setSocket] = useState<WebSocket | null>(null); // instancia del socket

	// necesitas un useEffect para que la función del socket se ehecute cada vez que se dispare
	useEffect(() => {
		const ws = new WebSocket(url); // creas el websocket

		// establecer el ws en el state
		// se puede hacer con un .addEventListener o con un ws.onopen
		// ws.onopen = () => {
		// 	setSocket(ws);
		// };
		ws.addEventListener("open", () => {
			setSocket(ws);
			setStatus("connected");
		});

		ws.addEventListener("close", () => {
			// puedes hacerlo null o mantenerla (sin hacer este reset a null) por si tienes algún client id
			setSocket(null);
			setStatus("disconnected");
		});

		ws.addEventListener("error", (event) => {
			// puedes hacerlo null o mantenerla (sin hacer este reset a null) por si tienes algún client id
			console.error({ customError: event });
		});

		//TODO: onmessage

		return () => {
			/**
			 * cada vez que se lance una nueva conexión o se cambie una url,
			 * es decir, cada vez que el useEffect tenga que actuar, necesitas
			 * cerrar los ws porque sino mantendrás conexiones abiertas innecesarias
			 *
			 */

			/*
			  es <= porque readyState es un número y las constantes de WebSocket tb lo son
			  	CONNECTING = 0
					OPEN       = 1
					CLOSING    = 2
					CLOSED     = 3
				por lo que si <= OPEN es que se cerrará la conexión (ws.close()) cuando el 
				readyState sea <= 1, es decir, cubre los casos 0 y 1, connecting y open pero 
				no hará nada cuando se vaya a cerrar op esté cerrada ya

			*/
			if (ws.readyState <= WebSocket.OPEN) {
				// tb puedes hacer esto cuando el estado del socket cambies
				ws.close();
			}
		};
	}, [url]);

	return (
		// en los providers ya no hace falta usar el .prvider -> WebsocketContext.provider
		<WebsocketContext value={{ status: status }}>{children}</WebsocketContext>
	);
};
