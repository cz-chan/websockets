import { SERVER_CONFIG } from "./config/server-config.ts";

import indexHtml from "../public/index.html";
import { generateUuid } from "./utils/generate-uuid.ts";
import type { WebSocketData } from "./types";
import {
	createQueueStateMessage,
	handleMessage,
} from "./handlers/message.handler.ts";

import { TicketQueueStore } from "./store/ticket-queue.store.ts";
import { configVariables } from "./config/variables.ts";
import { TicketQueueService } from "./services/ticket-queue.service.ts";

export const createServer = () => {
	// creamos la store y el service -> aquí arriba solo se ejecuta una vez, cuando arranca el server
	const store = new TicketQueueStore({
		maxRecentlyServed: configVariables.DEFAULT_RECENTLY_SERVE_TICKET,
	});
	const service = new TicketQueueService(store);

	const server = Bun.serve<WebSocketData>({
		port: SERVER_CONFIG.port,

		routes: {
			"/": indexHtml,
		},

		fetch(req, server) {
			//* Identificar nuestros clientes
			const clientId = generateUuid();
			const upgraded = server.upgrade(req, {
				data: { clientId },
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

				// en cuanto un cliente se conecta, le enviar inmediata. cuál es el estado actual
				const initialStateMessage = createQueueStateMessage(service);
				ws.send(JSON.stringify(initialStateMessage));
			},
			message(ws, message: string) {
				//* Todos los mensajes que llegan al servidor de la misma forma
				// Se envía a un Handler General
				const { personal, broadcast } = handleMessage(message, service);

				for (const personalMessage of personal) {
					ws.send(JSON.stringify(personalMessage));
				}
				for (const broadcastMessage of broadcast) {
					// si es para todos tiene que ser con un .PUBLISH
					ws.publish(
						SERVER_CONFIG.defaultChannelName, // primero el canal
						JSON.stringify(broadcastMessage), // después la data que tiene que recibir
						// si los pones al reves, al estar suscrito a la data, nunca va a escuchar el otro usuario
						// nada porque no existe ese canal pero al hacer un reaload sí le va a cargar porque
						// esa data estaba en el server y al hacerlo, la devuleve
					);
				}
			},

			close(ws, code, message) {
				//! Una vez que el cliente se desconecta, "de-suscribir" del canal por defecto
				// console.log(`Cliente desconectado: ${ws.data.clientId}`);
				ws.unsubscribe(SERVER_CONFIG.defaultChannelName);
			}, // a socket is closed
		}, // handlers
	});

	return server;
};
