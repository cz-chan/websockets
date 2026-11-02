/*
  este archivo es una copia del 05-socket-maps-frontend para reciclar el contenido
  hecho en el frontend porque el uso del contexto es similar
*/

import {
	createContext,
	useCallback,
	useEffect,
	useRef,
	useState,
	type ReactNode,
} from "react";

import type {
	ClientMessage,
	ServerMessage,
} from "../../types/socket-message.type";

type ConnectionStatus =
	| "offline"
	| "connecting"
	| "connected"
	| "disconnected"
	| "error";

// este listener es lo que el cliente tiene para estar escuchando un mensaje del SERVER concreto
// sin tener que estar renderizando el componente de react cada vez que recibe algo.
// es decir, se puede suscribir a cualquier socket/canal que quiera de manera independiente
// el cliente se suscribe al listener
export type SocketMessageListener = (message: ServerMessage) => void;

// esta interfaz es lo que el cliente tiene para usar el ws desde cualquier componente
// sin tener que tocar el socket directamente.
// es decir, puede ver cómo está la conexión, abrirla o cerrarla y enviar o recibir mensajes
// y toda la lógica (reconexión, JSON) se queda en el provider
interface WebSocketContextState {
	status: ConnectionStatus;
	socketId: string | null;
	// métodos
	connectToServer: () => void;
	disconnect: () => void;
	send: (message: ClientMessage) => void;
	// ⬇️ esta es la solución a la ingente cantidad de posibles mensajes
	// (imagina escuchar todos los movimientos a la vez de todos los usuairos)
	subscribeToMessage: (listener: SocketMessageListener) => () => void;
}

// uso set porque no permite duplicados y está fuera porque quieres eficiencia y que no se rerenderice
// y así después quiero eliminar  las suscripciones a los mensajes
const messageListenersRef = new Set<SocketMessageListener>();

// contexto para react que es del tipo que necesitas para poder tener los métodos que le
// harían falta a react para entender la app
export const WebsocketContext = createContext({} as WebSocketContextState);

// variable aleatoria que se va a ir incrementando poco a poco para volver
// a reconectar cuando el servidor se haya caido para no tener la ingente cantidad
// de usuario conectándose a la vez
// let reconnectInterval = 500;

// variable para intentar un número máximo de intentos de reconexión
const MAX_ATTEMPTS = 10;
// let countAttempts = 0;

// númeor máximo para el siguiente intento. es útil tener ambos números, un número míunimo
// y otro máxiumo (no muy grande) para evitar largas esperar. al incio, gracias al 500ms*2,
// el tiempo de recarga es muy bajo, pero cunado llega al intento8/9/10, se hacen más largos
// por lo qeu yo no qyiero hacer esperar tanto pero sí quiero que se incremente el timepo que
// tarda en el reintento y en la implementación de este, lo ue hago es un Math.min(a,b) y qeu
// elija el que sea más pequeño
const MAX_TIME_INTERVAL = 30000;

interface Props {
	children: ReactNode;
	url: string;
}

export const WebsocketProvider = ({ children, url }: Props) => {
	// creamos los distintos estados que pueden haber
	const [status, setStatus] = useState<ConnectionStatus>("disconnected");

	const [socketId, setSocketId] = useState<string | null>(null);

	// necesitamos crear un ref para saber cuando debería, o no, intentar reconectarse de manera automática
	const shouldReconnect = useRef(true); // por defecto true para mejorar experiencia

	// uso useRefs en vez de variables normales para el reconnectInterval.t countAttempt
	// porque así evito que los providers compartan el mismo tiempo y que cada uno tenga el suyo
	const reconnectInterval = useRef<number>(500);
	const countAttempts = useRef<number>(0);

	// status de la conexión del ws. esto no es necesario, salvo que quieras observar los estados
	// en producción esto se debería quitar o poner en un logger
	useEffect(() => {
		console.log({ status });
	}, [status]);

	/*
	para un socket es más eficiente usar un useRef en vez un useState porque no quieres hacer nada
	si el socket cambia ya que no pinta nada en pantalla, es solo una herramienta (un obj)
	const [socket, setSocket] = useState<WebSocket | null>(null);
	
	!regla: si cambiar algo implica que se debe cambiar en pantalla, se usa useState, sino useRef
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

			// necesito colocar estas 2 variables reseteadas aquí porque si el servidor cae y se vuelve
			// a reconectar antes de MAX_ATTEMPTS, se mantendrían los valores de las variables
			countAttempts.current = 0;
			reconnectInterval.current = 500;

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
				// aquí se podría validar la data que viene con zod porque este message nunca
				// entraría al if ya que no existe nada relacionado al WELCOME y le estoy diciendo
				// que es de tipo any pero jugando con él aún sin validar nada.
				const message = JSON.parse(event.data);
				// setLastMessage(message);
				// console.log({ message });

				// este welcome serviría para mostrar al propio cliente un mensaje de bienvenida, solo
				// a él conun ws.send (tb habría que implementarlo en el message.handler.ts)
				if (message.type === "WELCOME") {
					setSocketId(message.payload.clientId);
				}

				// emitir el mensaje a los listerners/clientes conectados y suscritos a esos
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
		setSocketId(null);

		// también necesito limpiar las variables de countAttempts.current y reconnectInterval.current a sus
		// valores por defecto proqeu en el caso de que falle la conexión y el usurio se desconecte
		// de manera intencionada, y vuelva a conectarse y siga fallando, estas variables de
		// podrán resetearse a no ser que las coloque aquí
		countAttempts.current = 0;
		reconnectInterval.current = 500;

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
		() => {
			// aquí es donde se setearian las cookies

			setStatus("connecting");
			connect();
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

	/*
    función de re-conexión:

    si está en desconnected y tiene shouldReconnected en true, significa que se ha ido la
    conexión y tiene que intentar volver a conectarse por lo que entraría a este useEffect
    
    al estar el estado en disconnected, entra en el if y en el setTimeout, el status se pone
    en connecting e intenta la reconexión.

    al estar status en connecting, sale del useEffect. 

    el problema esta en si el server está caido, si esto pasa, la comparación del ws.close:
      if (socket.current === ws) {
          socket.current = null;
          setStatus("disconnected");
      }
    le dice al status que ahora es disconnected por lo que vuelve a entrar al useEffect de intento
    de reconexión
  */
	useEffect(() => {
		// use effect para la reconexión
		// evaluación del should para saber si está en true o false ya que si está en false,
		// no queremos hacer los reintentos de conexión porque se ha desconectado conscientemente
		if (!shouldReconnect.current) return;

		if (status === "connecting" || status === "connected") return;

		// la importancia de este if es que esté ANTES del setTimeout porqque no tendría sentido empezar
		// un timer para justo después cancelarlo, por lo que antes de que se inicialize, directamente
		// salgo
		if (countAttempts.current === MAX_ATTEMPTS) {
			setStatus("offline");
			countAttempts.current = 0;
			reconnectInterval.current = 500;

			return;
		}

		// ojo, tiene que ser un timeout porqeu este no guarda en referencia el primer valor y permite
		// modificar el tiempo de la reconexión, el setInterval no lo permite. se queda con el primer dato leído
		let interval: ReturnType<typeof setTimeout>;
		if (status === "disconnected") {
			// para reconectar quieres que intente la conexión cada x tiempo random y autoincremental
			// para que no todo los clientes se reconecten a la vez y evitar la saturación

			// esta conexión random es lo que se llama jitter y es util crearla aquí dentro para que se
			// vuelva a crear y dar un nuevo valor cada vez que el bucle se crea pero manteniendo el incremento
			const randomReconnection = Math.random() * reconnectInterval.current;

			interval = setTimeout(() => {
				console.log(
					`reconnecting every ${Math.round(randomReconnection)} milisecond...`,
				);

				setStatus("connecting");
				connect();

				// se podría validar que si lo intenta más de 10 veces (?) elimina la conexión y no vuelve a intentarlo
				// variable min random para elegir el número más pequeño entre ambos para evitar largos tiempo de espera
				// al intentar la reconexiñon
				reconnectInterval.current = Math.min(
					MAX_TIME_INTERVAL,
					reconnectInterval.current * 2,
				);

				countAttempts.current++;
			}, randomReconnection);
		}

		// despues del interval y haberte conectado (si es que sucede) quieres limpuar el status
		return () => {
			if (interval) {
				clearTimeout(interval);
			}
		};
	}, [status, connect]);

	const send = (message: ClientMessage) => {
		if (!socket.current) return;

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
