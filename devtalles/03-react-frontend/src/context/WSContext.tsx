/*
aquí es donde va a estar todo el contenido relacionado con la conexión de websockets
en react se usa la 'context api' para manejar el estado global ya que en este caso quiero que todas
las páginas escuchen los WS pero tb puedes hacerlo por archivo

(puede venir útil para crear un btn de corazón en mi blog...)
*/

import { createContext, ReactNode, useState } from "react";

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

	return (
		// en los providers ya no hace falta usar el .prvider -> WebsocketContext.provider
		<WebsocketContext value={{ status: status }}>{children}</WebsocketContext>
	);
};
