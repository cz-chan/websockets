import {
	createContext,
	useCallback,
	useEffect,
	useRef,
	useState,
	type ReactNode,
} from "react";

import type { Client, LatLng } from "../../types";

import Cookies from "js-cookie";

type ConnectionStatus =
	| "offline" // este es el primer status porque no queremos que se conecte por defecto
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

// este listener es la clave para mandar mensajes con una suscripción sin tener que estar con rerender
export type SocketMessageListener = (message: SocketResponse) => void;

interface WebSocketContextState {
	status: ConnectionStatus;
	// el lastMessage si recibe muchos mssgs va a estar siempre intentando actualizarse
	// y puede que nunca sea el "last message" sino que siempre esté intentando llegar a
	// él creando una cola "infinita" pero si hay pocas comunicaciones, es suficiente
	// lastMessage: SocketResponse | null;
	// la solución a escuchar esa ingente cantidad de mensajes sin usar useStates ni re-renders ⬇️

	socketId: string | null;
	// métodos
	connectToServer: (name: string, color: string, latLng: LatLng) => void;
	disconnect: () => void;
	send: (message: SocketMessage) => void;
	// ⬇️ esta es la solución a la ingente cantidad de posibles mensajes
	// (imagina escuchar todos los movimientos a la vez de todos los usuairos)
	subscribeToMessage: (listener: SocketMessageListener) => () => void;
}

// uso set porque no permite duplicados y está fuera porque quieres eficiencia y que no se rerenderice
// y así después quiero eliminar  las suscripciones a los mensajes
const messageListenersRef = new Set<SocketMessageListener>();
// esto es lo que viene del Socket (server), mensajes que dicen qué ha hecho el cliente
// console.log({ messageListenersRef });

// contexto para react que es del tipo que necesitas
export const WebsocketContext = createContext({} as WebSocketContextState);

interface Props {
	children: ReactNode;
	url: string;
}

export const WebsocketProvider = ({ children, url }: Props) => {
	// creamos los distintos estados que pueden haber
	const [status, setStatus] = useState<ConnectionStatus>("offline");

	const [socketId, setSocketId] = useState<string | null>(null);

	// necesitamos crear un ref para cuando debería, o no, intentar reconectarse de manera automática
	const shouldReconnect = useRef(true); // por defecto true para mejorar experiencia

	// status de la conexión del ws. esto no es necesario, salvo que quieras observar los estados
	useEffect(() => {
		console.log({ status });
	}, [status]);

	/*
	para un socket es más eficiente usar un useRef en vez un useState porque no quieres hacer nada
	si el socket cambia ya que no pinta nada en pantalla, es solo una herramienta (un obj)
	const [socket, setSocket] = useState<WebSocket | null>(null);
	
	!regla:si cambiar algo implica que se debe cambiar en pantalla, se usa useState, sino useRef
	*/
	const socket = useRef<WebSocket | null>(null);

	// const [lastMessage, setLastMessage] = useState<SocketResponse | null>(null);

	// creamos la conexión con el socket con los distintos mensajes que puede tener
	const connect = useCallback(() => {
		// usamos useCallback para que la referencia a la función no cambie si no cambia la url.
		// solo se ejecuta al montar el componente o al cambiar la url(o parámetro que elijas)

		// tengo que poner esto: socket.current?.close(); porque si existe un socket,
		// (p. ej. un intento de reconexión todavía en CONNECTING), existiría
		// un socket por lo que sí existiría el método .close() y lo cierro antes de intentar
		// con un nuevo reintento de conexión.  pero si no existe, esto no haría nada
		if (socket.current) socket.current.close();

		const ws = new WebSocket(url);

		// si no asignamos el .current del socket al ws que creas, current se mantiene en null porque nunca
		// se le ha cambiado el estado
		socket.current = ws;

		// en este useCallback, tu quieres mantener la conexión activa por lo que el should debe ser true
		// porque en el caso de perderla, no ha sido el usuario el que le ha dado a disconnect
		shouldReconnect.current = true;

		// uso listener pero tb podria ser el ws.onopen... onclose, onmessage
		ws.addEventListener("open", () => {
			// setSocket(ws);

			setStatus("connected");
		});

		ws.addEventListener("close", () => {
			// setSocket(null); // no usamos el useState para el socket
			// console.log("close event call");

			// cerramos la conexión
			if (socket.current === ws) {
				socket.current = null;
				setStatus("disconnected");
			}
		});

		ws.addEventListener("message", (event) => {
			try {
				const message = JSON.parse(event.data);
				// setLastMessage(message);
				// console.log({ message });
				if (message.type === "WELCOME") {
					setSocketId(message.payload.clientId);
				}

				// emitir el mensaje a los mensajes conectados
				messageListenersRef.forEach((listener) => listener(message)); // esto evita usar rxjs
				// console.log({ messageListenersRef });
			} catch (error) {
				console.error("invalid socket message", error);
			}
		});

		ws.addEventListener("error", (error) => {
			console.error({ error: error });
		});

		return ws; // sin este return el ws del siguente useeffect es void
	}, [url]);

	// esta funcion es para cuando un usuario se desconecta INTENCIONADAMENTE
	const disconnect = () => {
		socket.current?.close(); // esto es lo que realmente cierra el socket
		socket.current = null; // esto solo no cerra el socket, solo purga la referencia

		// si se desconecta intencionadamente el shouldReconnect no debería estar en true
		shouldReconnect.current = false;

		// cuando lo desconecto de manera manual, tengo que borrar tb las cookies para que no se mantenga
		// abierto ya que de ellas depende que esté o no online
		Cookies.remove("name");
		Cookies.remove("color");
		Cookies.remove("coords");

		setSocketId(null);

		setStatus("offline"); // offline porque MANUALMENTE te desconectaste
	};

	// debería usar el useCallback cuando NO estoy en el compiler de React porque ya
	// guarda por defecto funciones (como si hubiera puesto el callback o useMemo)
	// uso useCallback porque memoriza una función hasta que cambie las referencias qeu le pongo
	// uso useCallback y no useMemo porque quiero una función y no un valor
	const connectToServer = useCallback(
		// esta es la función que conecta al ws server y no el connect porqeu para conectarte a ese
		// wsserver necesitas OBLIGATORIAMENTE (así es como hemos ehcho que funcione) las cookies de
		// color, name y coords
		(name: string, color: string, latLng: LatLng) => {
			if (status === "connecting" || status === "connected") return;

			// aquí necesitop leer cookies porque es donde va a leer las properties que se le pasan
			// así lo pusumos en el server
			Cookies.set("name", name);
			Cookies.set("color", color);
			Cookies.set("coords", JSON.stringify(latLng));
			setStatus("connecting");
			connect();
			// console.log({ name, latLng, color });)
		},
		[connect],
	);

	// para suscribirse a lso mensjaes
	const subscribeToMessages = (listerner: SocketMessageListener) => {
		messageListenersRef.add(listerner);

		// función de limpieza para no acumular
		return () => {
			messageListenersRef.delete(listerner);
		};
	};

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
		// use effect para la reconexión
		// evaluación del should para saber si está en true o false ya que si está en false,
		// no queremos hacer los reintentos de conexión porque se ha desconectado conscientemente
		if (!shouldReconnect.current) return;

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
		if (!socket.current) throw new Error("Socket not connected");

		// esto ya no es neceario
		// if (status !== "connected")
		// 	throw new Error("Socket not connected (status)");

		const jsonMessage = JSON.stringify(message);
		socket.current?.send(jsonMessage);
	};

	return (
		<WebsocketContext
			value={{
				status: status,
				send: send,
				connectToServer: connectToServer,
				disconnect: disconnect,
				socketId: socketId,
				subscribeToMessage: subscribeToMessages,
				// lastMessage: lastMessage,
			}}
		>
			{children}
		</WebsocketContext>
	);
};
