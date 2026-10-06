import {
	createContext,
	useCallback,
	useEffect,
	useState,
	type ReactNode,
} from "react";

import type { Client, LatLng } from "../../types";

type ConnectionStatus =
	| "offline"
	| "connecting"
	| "connected"
	| "disconnected"
	| "error";

// Tipados específicos
export type SocketMessage =
	// estos son los mensajes específicos que vas a enviar desde la app al cliente (server -> cliente)
	// son los mismos tipos que tiene que tener el backend 04-socket-maps/src/types/index.ts
	// en el back es IncomingWSMessage
	| {
			type: "CLIENT_REGISTER";
			payload: {
				name: string;
				color: string;
				coords: LatLng;
			};
	  }
	| {
			type: "CLIENT_MOVING";
			payload: {
				clientId: string;
				coords: LatLng;
			};
	  }
	| {
			type: "GET_CLIENTS";
			// payload?: any; // todo: imagina que solo quieres recibir los users que estén cerca
	  };

// esto en el back es OutGoingWsMessage
export type SocketResponse =
	| {
			type: "ERROR";
			payload: { message: string };
	  }
	| {
			type: "WELCOME";
			payload: Client;
	  }
	| {
			type: "CLIENTS_STATE";
			payload: Client[];
	  }
	| {
			type: "CLIENT_JOINED";
			payload: Client;
	  }
	| {
			type: "CLIENT_MOVING";
			payload: Client;
	  }
	| {
			type: "CLIENT_LEFT";
			payload: { clienytId: string };
	  };

interface WebSocketContextState {
	status: ConnectionStatus;
	// el lastMessage si recibe muchos mssgs va a estar siempre intentando actualizarse
	// y puede que nunca sea el last message sino que siempre esté intentando llegar a
	// él creando una coal "infinita" pero si hay pocas comunicaciones, es suficiente
	// lastMessage: SocketResponse | null;
	send: (message: SocketMessage) => void;
}

// contexto para react que es del tipo que necesitas
export const WebsocketContext = createContext({} as WebSocketContextState);

interface Props {
	children: ReactNode;
	url: string;
}

export const WebsocketProvider = ({ children, url }: Props) => {
	// creamos los distintos estados que pueden haber
	const [status, setStatus] = useState<ConnectionStatus>("offline");
	const [socket, setSocket] = useState<WebSocket | null>(null);
	// const [lastMessage, setLastMessage] = useState<SocketResponse | null>(null);

	// creamos la conexión con el socket con los distintos mensajes que puede tener
	const connect = useCallback(() => {
		// usamos useCallback para que la referencia a la función no cambie si no cambia la url.
		// solo se ejecuta al montar el componente o al cambiar la url(o parámetro que elijas)

		const ws = new WebSocket(url);

		// uso listener pero tb podria ser el ws.onopen... onclose, onmessage
		ws.addEventListener("open", () => {
			setSocket(ws);
			setStatus("connected");
		});

		ws.addEventListener("close", () => {
			setSocket(null); // cerramos la conexión
			setStatus("disconnected");
		});

		ws.addEventListener("message", (event) => {
			const message = JSON.parse(event.data);
			// setLastMessage(message);
			// console.log({ message });
		});

		ws.addEventListener("error", (error) => {
			console.error({ error: error });
		});

		return ws; // sin este return el ws del siguente useeffect es void
	}, [url]);

	// los useEffect los usas para pasar las variables de las que depende por referencia para no
	// hacer un rereder de los componentes que no hacen falta
	// este efecto de reconexión lo comento proque quieres conectarte MANUALMENTE
	// useEffect(() => {
	// 	const ws = connect();
	// 	return () => {
	// 		/*
	// 			ada vez que se lance una nueva conexión o se cambie una url,
	// 		 	es decir, cada vez que el useEffect tenga que actuar, necesitas
	// 		 	cerrar los ws porque sino mantendrás conexiones abiertas innecesarias
	// 		  es <= porque readyState es un número y las constantes de WebSocket tb lo son
	// 		  	CONNECTING = 0
	// 				OPEN       = 1
	// 				CLOSING    = 2
	// 				CLOSED     = 3
	// 			por lo que si <= OPEN es que se cerrará la conexión (ws.close()) cuando el
	// 			readyState sea <= 1, es decir, cubre los casos 0 y 1, connecting y open pero
	// 			no hará nada cuando se vaya a cerrar op esté cerrada ya
	// 		*/
	// 		if (ws.readyState <= WebSocket.OPEN) {
	// 			// tb puedes hacer esto cuando el estado del socket cambies
	// 			ws.close();
	// 		}
	// 	};
	// }, [connect]);

	// Función básica de re-conexión
	useEffect(() => {
		let interval: ReturnType<typeof setInterval>;
		if (status === "disconnected") {
			// para reconectar quieres que intente la conexión cada x tiempo random y autoincremental
			// para que no todo los clientes se reconecten a la vez y evitar la saturación

			interval = setInterval(() => {
				console.log("reconnecting every 1 second...");

				connect();
			}, 1000);
		}

		// despues del interval y haberte conectado (si es que sucede) quieres limpuar el status
		return () => {
			if (interval) {
				clearInterval(interval);
			}
		};
	}, [status, connect]);

	const send = (message: SocketMessage) => {
		if (!socket) throw new Error("Socket not connected");
		if (status !== "connected")
			throw new Error("Socket not connected (status)");

		const jsonMessage = JSON.stringify(message);
		socket.send(jsonMessage);
	};

	return (
		<WebsocketContext
			value={{
				status: status,
				send: send,
				// lastMessage: lastMessage,
			}}
		>
			{children}
		</WebsocketContext>
	);
};
