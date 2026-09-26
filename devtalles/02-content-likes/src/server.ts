// https://bun.com/docs/runtime/http/websockets

import { SERVER_CONFIG } from "./config/server.config";
import index from "../public/index.html";
import { generateUUID } from "./utils/generate-uuid";
import type { WebSocketData } from "./types/ws-data.type";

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
			message(ws, message) {
				console.log({ message });
			}, // a message is received

			open(ws) {
				console.log(`client connected`, `USER: ${ws.data.clientId}`);
			}, // a socket is opened

			close(ws, code, message) {
				console.log(`client disconnected`);
			}, // a socket is closed

			// drain(ws) {}, // the socket is ready to receive more data
		}, // handlers
	});

	return server;
};
