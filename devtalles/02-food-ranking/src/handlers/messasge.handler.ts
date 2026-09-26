import type { WebSocketResponse } from "../types/websockets/ws-response.type";

export const handleMessage = (message: string): WebSocketResponse => {
	// el message debe validarse que sea el tipo que a JSON.parse "le gusta"
	// sino se romperá. El message es un string que está serializando a un obj
	// pq solo puedo enviar string, por eso hago un stringify en el server y ahora un parse

	try {
		const jsonData = JSON.parse(message);
		console.log("un message", message);
		// TODO validar objeto json

		const { type, payload } = jsonData;

		switch (type) {
			case "FOOD_ADDED":
				return {
					type: "FOOD_ADDED",
					payload: {},
				};

			default:
				return createErrorResponse(`Unknown message type: "${type}"`);
		}
	} catch (error) {
		console.error("invalid message", error);
		return createErrorResponse(`Validation error: ${error}`);
	}
};

const createErrorResponse = (error: string): WebSocketResponse => {
	return {
		type: "ERROR",
		payload: { error: error },
	};
};
