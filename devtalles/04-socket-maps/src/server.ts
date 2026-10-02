import { SERVER_CONFIG } from "./config/server.config";

import indexHtml from "../public/index.html";
import { generateUuid } from "./utils/generate-uuid";
import type { WebSocketData } from "./types";
import {
	handleClienRegister,
	handleClientLeft,
	handleMessage,
} from "./handlers/message.handler";
import { ClientsService } from "./service/clients.service";
import { ClientsStore } from "./store/clients.store";

export const createServer = () => {
	// creamos la store y el service -> aquí arriba solo se ejecuta una vez, cuando arranca el server
	const store = new ClientsStore();
	const service = new ClientsService(store);

	const server = Bun.serve<WebSocketData>({
		port: SERVER_CONFIG.port,

		routes: {
			"/": indexHtml,
		},

		fetch(req, server) {
			// de las cookies voy a obtener el name, color y coords para satisfacer la interfaz WebSocketData
			const cookies = new Bun.CookieMap(req.headers.get("cookie")!);

			/*
			creamos la store y el service
			const store = new ClientsStore();
			const service = new ClientsService(store);
			
			si coloco estas líneas aquí, cada vez que se ejecuta el fetch se hace la creación del 
			store y service, incluido en el handlshake por lo que cada cliente tendría un store propio
			*/

			//* Identificar nuestros clientes
			const clientId = generateUuid(); // id único que viene del servidor por eso no está en cookies
			const name = cookies.get("name");
			const color = cookies.get("color") || "#555";
			const coords = cookies.get("coords")
				? JSON.parse(cookies.get("coords")!)
				: null;

			if (!name || !coords)
				return new Response("Name and coords are required to connect", {
					status: 400,
				});

			const upgraded = server.upgrade(req, {
				data: { clientId, name, color, coords },
			});

			if (upgraded) {
				return undefined;
			}

			return new Response("Upgrade failed", { status: 500 });
		},
		websocket: {
			open(ws) {
				//! Una nueva conexión
				// console.log(`Cliente: ${ws.data.clientId}`);
				//! Suscribir el cliente a un canal por defecto
				ws.subscribe(SERVER_CONFIG.defaultChannelName);
				// ! (opcional) Aquí se puede emitir el primer mensaje al cliente
				// Emitir el primer mensaje al cliente que se acaba de conectar
				// ws.send({ type: 'my_type', payload: { message: 'Some Payload' } });
				//! Emitir el mensaje a todos los clientes conectados (-1 cliente que se acaba de conectar)
				// ws.publish(SERVER_CONFIG.defaultChannelName, JSON.stringify(handleGetParties()));

				// registro de entrada y salida de clientes
				const welcomMessage = handleClienRegister(
					ws.data.clientId,
					ws.data,
					service,
				);
				// los for-of los hago para enviar los mensajes a todos los integrantes que les corresponden
				for (const personalMessage of welcomMessage.personal) {
					ws.send(JSON.stringify(personalMessage));
				}
				for (const broadcastMessage of welcomMessage.broadcast) {
					ws.publish(
						// ojo: un publish hasta que llegue a todos excepto al cliente que lo envía
						SERVER_CONFIG.defaultChannelName,
						JSON.stringify(broadcastMessage),
					);
				}
			},
			message(ws, message: string) {
				//* Todos los mensajes que llegan al servidor de la misma forma
				// Se envía a un Handler General
				const response = handleMessage(ws.data.clientId, message, service); // id = persona que manda el ws
				// const responseString = JSON.stringify(response);

				// los for-of los hago para enviar los mensajes a todos los integrantes que les corresponden
				for (const personalMessage of response.personal) {
					ws.send(JSON.stringify(personalMessage));
				}
				for (const broadcastMessage of response.broadcast) {
					ws.publish(
						// ojo: un publish hasta que llegue a todos excepto al cliente que lo envía
						SERVER_CONFIG.defaultChannelName,
						JSON.stringify(broadcastMessage),
					);
				}

				//! Si hay que enviar a todos los clientes conectados (publish + send)
				// ws.send(responseString);
				// ws.publish(SERVER_CONFIG.defaultChannelName, responseString);
			},
			close(ws, code, message) {
				//! Una vez que el cliente se desconecta, "de-suscribir" del canal por defecto
				// console.log(`Cliente desconectado: ${ws.data.clientId}`);
				ws.unsubscribe(SERVER_CONFIG.defaultChannelName);

				/* 
				emitir que el cliente se va pero no desde el cliente sino desde el servidor: no ws. sí server
				ws.publish significa "publica en el canal desde este socket, a todos menos a mí".
				Depende de un socket vivo, y cuando se ejecuta close ese socket ya está cerrado.

				server.publish publica desde el servidor, sin depender de ningún socket. 
				Llega a todos los suscritos al canal
				*/
				const left = handleClientLeft(ws.data.clientId, service);
				for (const broadcastMessage of left.broadcast) {
					// ws.publish( //! ojo no ws. sí server
					server.publish(
						SERVER_CONFIG.defaultChannelName,
						JSON.stringify(broadcastMessage),
					);
				}
			}, // a socket is closed
		}, // handlers
	});

	return server;
};
