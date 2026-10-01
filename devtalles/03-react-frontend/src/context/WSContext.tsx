/*
aquí es donde va a estar todo el contenido relacionado con la conexión de websockets
en react se usa la 'context api' para manejar el estado global ya que en este caso quiero que todas
las páginas escuchen los WS pero tb puedes hacerlo por archivo

(puede venir útil para crear un btn de corazón en mi blog...)
*/

import {
	createContext,
	ReactNode,
	useCallback,
	useEffect,
	useRef,
	useState,
} from "react";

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

	// sueRef para controlar las veces que intenta la reconexión y a la décima deje de intentarlo
	// ref y no state porque no hace falta que el número sea visto pof el user y evitamos re-render
	const reconnectCount = useRef(0);

	/*
	uso un useCallback para envolver la función porque todo lo que esté dentro del 
	componente de react se va a renderizar cada cez que haya algún cambio en 
	el children o la url (así está construido) pero lo único que queres es que se
	reconecte cunado la url cambie
	*/
	const connect = useCallback(() => {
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

		// cada vez que te desconectas del ws necesitas crear de nuevo canal de comunicación y
		// un listener para poder enviar los mensjaes. el socket (useState) y el ws son el mismo
		ws.addEventListener("message", (event) => {
			// console.log(event);

			const message = JSON.parse(event.data); // viene string y tienes que pasarlo a obj
			console.log({ message });
		});

		return ws;
	}, [url]);

	// necesitas un useEffect para que la función del socket se ehecute cada vez que se dispare
	useEffect(() => {
		// const ws = new WebSocket(url); // creas el websocket

		// // establecer el ws en el state
		// // se puede hacer con un .addEventListener o con un ws.onopen
		// // ws.onopen = () => {
		// // 	setSocket(ws);
		// // };
		// ws.addEventListener("open", () => {
		// 	setSocket(ws);
		// 	setStatus("connected");
		// });

		// ws.addEventListener("close", () => {
		// 	// puedes hacerlo null o mantenerla (sin hacer este reset a null) por si tienes algún client id
		// 	setSocket(null);
		// 	setStatus("disconnected");
		// });

		// ws.addEventListener("error", (event) => {
		// 	// puedes hacerlo null o mantenerla (sin hacer este reset a null) por si tienes algún client id
		// 	console.error({ customError: event });
		// });

		//TODO: onmessage

		const ws = connect();
		return () => {
			/*
				ada vez que se lance una nueva conexión o se cambie una url,
			 	es decir, cada vez que el useEffect tenga que actuar, necesitas
			 	cerrar los ws porque sino mantendrás conexiones abiertas innecesarias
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
	}, [connect]);

	// los useEffect deben crearse por cada trabajo y no juntar 2 de ellos en uno solo para repartir depen.
	// esta es la función básica de re-conexión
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

	// función para enviar eventos al servidor
	const send = (message: unknown) => {
		// validaciones
		if (!socket) throw new Error("socket not connected");
		if (status !== "connected")
			throw new Error("socket not connected (status)");

		// lo pasamos a un string
		const jsonMessage = JSON.stringify(message);

		// envias el mensaje a través del socket
		socket.send(jsonMessage);
	};

	return (
		// en los providers ya no hace falta usar el .prvider -> WebsocketContext.provider
		<WebsocketContext value={{ status: status }}>{children}</WebsocketContext>
	);
};
