import { SERVER_CONFIG } from "./config/server-config";

import indexHTML from "../public/index.html";
import { generateUuid } from "./utils/generate-uuid";
import type { WebSocketData } from "./types";
import { handleMessage } from "./handlers/message.handler";
import { handleApiRequest } from "./handlers-rest";
import { verifyJWT } from "./utils/jwt-validation";
import type { Sender } from "./types/chat-message.type";
import { userService } from "./services/user.service";
import { handleGetGroupMessages } from "./handlers/group-message.handler";

export const createServer = () => {
	const server = Bun.serve<WebSocketData>({
		port: SERVER_CONFIG.port,

		routes: {
			"/": indexHTML,
		},

		async fetch(req, server) {
			// petición post para el login. solo si existe una petición POST al /api/login
			// se abre la pantalla login. en caso de no haberla, pasa directamente al ws
			const response = await handleApiRequest(req);
			if (response) {
				return response;
			}

			// identificar los clientes/users
			const cookies = new Bun.CookieMap(req.headers.get("Cookie") || "");
			/*
				una cookie con nombre X-Token (siendo la X algo que se puede modificar dependiendo de
				qué es lo que es ese token, es una identificación) significa que es personalizada.

				cuando más personalizada sea mejor pq más fácil será identidicarla
			*/
			const jwt = cookies.get("X-Token");
			if (!jwt) {
				// no permitimos nua conexión si no hay token
				//! ojo aquí estamos haciendo la validación de la existencia, no la veracidad del token
				return new Response("unauthorized", { status: 401 });
			}

			const isJWTValid = await verifyJWT(jwt);
			if (!isJWTValid) {
				//! aquí SÍ estamos validando que el JWT sea valido. su veracidad
				return new Response("unauthorized", { status: 401 });
			}

			const { userId } = isJWTValid;

			const user = await userService.getSenderById(userId);
			if (!user) {
				return new Response("unauthorized", { status: 401 });
			}

			//! solo y tan solo se conectará al ws si existe el cliente y se ha validado con la más estricta
			//! de las validaciones
			//* Identificar nuestros clientes
			const clientId = generateUuid();
			const upgraded = server.upgrade(req, {
				data: {
					clientId,
					email: user.email,
					name: user.name,
					userId: user.id,
				},
			});

			if (upgraded) {
				return undefined;
			}

			return new Response("Upgrade failed", { status: 500 });
		},
		websocket: {
			open(ws) {
				//! Una nueva conexión
				//! Suscribir el cliente a un canal por defecto
				//! DEBERÍA SER EL CHANNEL ID Y NO EL NAME, POR LO DICHO EN chat-message.service.ts
				ws.subscribe(SERVER_CONFIG.defaultChannelName);
				// esto sería para suscribir al propio usuario a un
				// canal con su nombre que sería lo mismo que tener un canal privado tuyo, es decir,
				// si tiene un usuario ese canal, puede mandarte un mensaje privado
				ws.subscribe(ws.data.userId);

				//! cuando te conectas necsitas: coger los mensajes del grupo y mandar mensaje que ese
				//! usuario está activo
				const groupMessages = handleGetGroupMessages();
				ws.send(JSON.stringify(groupMessages));

				// TODO:; USUARIO ACTIVO
			},
			async message(ws, message: string) {
				//* Todos los mensajes que llegan al servidor de la misma forma
				// Se envía a un Handler General
				const response = await handleMessage(message, ws.data);
				for (const message of response.personal) {
					ws.send(JSON.stringify(message));
				}

				for (const message of response.broadcast) {
					ws.publish(SERVER_CONFIG.defaultChannelName, JSON.stringify(message));
				}
			},
			close(ws, code, message) {
				//! Una vez que el cliente se desconecta, "de-suscribir" del canal por defecto

				ws.unsubscribe(SERVER_CONFIG.defaultChannelName);
				ws.unsubscribe(ws.data.userId);

				//TODO: NOTIFICAR LA DESCONECXIÓN
			}, // a socket is closed
		}, // handlers
	});

	return server;
};
