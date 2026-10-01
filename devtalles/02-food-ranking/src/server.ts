// https://bun.com/docs/runtime/http/websockets

import { SERVER_CONFIG } from "./config/server.config.ts";
import index from "../public/index.html";
import { generateUUID } from "./utils/uuid/generate-uuid.ts";
import type { WebSocketData } from "./domain/types/websockets/ws-data.type.ts";
import {
	handleGetKitchens,
	handleMessage,
} from "./handlers/messasge.handler.ts";
import { KitchenService } from "./services/kitchen.service.ts";
import { KitchenStore } from "./store/kitchen.store.ts";
import { createDefaultKitchens } from "./data/default-kitchens.data.ts";

export const createServer = () => {
	// necesito hacer las instancias del store y service para que se use en toda la app
	const kitchenStore = new KitchenStore(createDefaultKitchens);
	const kitchenService = new KitchenService(kitchenStore);

	const server = Bun.serve<WebSocketData>({
		port: SERVER_CONFIG.port,

		routes: {
			"/": index,
		},

		fetch(req, server) {
			// identificar los clientes
			const clientId = generateUUID();
			const upgraded = server.upgrade(req, {
				data: { clientId },
			});

			if (upgraded) {
				return undefined;
			}

			// upgrade the request to a WebSocket
			// if (server.upgrade(req)) {
			// 	return; // do not return a Response
			// }
			return new Response("upgrade failed", { status: 500 });
		},
		websocket: {
			open(ws) {
				// suscribes, por defecto, al cliente al canal
				ws.subscribe(SERVER_CONFIG.defaultChannelName);

				// hecho: alguien entra por primera vez -> emitir el estado actual del ranking del tipo de comida
				// es send porqeu al único que le interesa es al nuevo cliente que se conectó
				ws.send(JSON.stringify(handleGetKitchens(kitchenService)));

				// de esta forma lo que haces es tener dependencia de KITCHEN_LIST cuando ya existe
				// en el ws-response.type y ya lo has estás creando esa misma respuesta en el
				// messasge.handler con el handleGetKitchens
				// JSON.stringify({
				// 	type: "KITCHEN_LIST",
				// 	payload: kitchenService.getAll(),
				// }),

				console.log(`client connected`);
				console.log(`USER: ${ws.data.clientId}`);
			}, // a socket is opened

			message(ws, message: string) {
				// por ahora hago el mssg string pero no es buea práctica

				const response = handleMessage(message, kitchenService);

				// aquí es donde hago la serialización del servidor al cliente del json
				const responseString = JSON.stringify(response);

				if (response.type === "ERROR") {
					// solo le mandas el mensaje a la persona que comete el error y no a todos. .publish()
					ws.send(responseString);
					return; // siempre return
				}

				// la mayoría de types quiero notificar a todos los usurios excepto error y la petición de los tipos de comida
				if (response.type === "KITCHEN_LIST") {
					ws.send(responseString);
					return;
				}

				// si todo sale bien ⬇️ notifico a todos los usuarios de que algo se ha actualizado
				ws.send(responseString);
				ws.publish(SERVER_CONFIG.defaultChannelName, responseString);
			}, // a message is received

			close(ws, code, message) {
				console.log(`client disconnected`);

				ws.unsubscribe(SERVER_CONFIG.defaultChannelName); // elimina la suscripción cuando se cierra
			}, // a socket is closed

			// drain(ws) {}, // the socket is ready to receive more data
		}, // handlers
	});

	return server;
};
