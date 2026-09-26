// https://bun.com/docs/runtime/http/websockets

import { SERVER_CONFIG } from "./config/server.config";
import index from "../public/index.html";
import { generateUUID } from "./utils/generate-uuid";
import type { WebSocketData } from "./types/websockets/ws-data.type";
import { handleMessage } from "./handlers/messasge.handler";

export const createServer = () => {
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

				console.log(`client connected`);
				console.log(`USER: ${ws.data.clientId}`);
			}, // a socket is opened

			message(ws, message: string) {
				// por ahora hago el mssg string pero no es buea práctica

				const response = handleMessage(message);
			}, // a message is received

			close(ws, code, message) {
				console.log(`client disconnected`);
			}, // a socket is closed

			// drain(ws) {}, // the socket is ready to receive more data
		}, // handlers
	});

	return server;
};
