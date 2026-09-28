import type { WebSocketMessage } from "../domain/types/websockets/ws-message.type.ts";
import type { WebSocketResponse } from "../domain/types/websockets/ws-response.type.ts";

const createErrorResponse = (error: string): WebSocketResponse => {
	return {
		type: "ERROR",
		payload: { error: error },
	};
};

// handlers específicos
export const handleaddKitchen = (payload: unknown): WebSocketResponse => {
	return {
		type: "KITCHEN_ADDED",
		payload: {
			name: "new KITCHEN",
		},
	};
};

export const handleGetKitchens = (): WebSocketResponse => {
	return {
		type: "KITCHEN_LIST",
		payload: null,
	};
};

export const handleUpdateKitchen = (payload: unknown): WebSocketResponse => {
	return {
		type: "KITCHEN_UPDATED",
		payload: {
			name: "new KITCHEN",
		},
	};
};
export const handleDeleteKitchen = (payload: unknown): WebSocketResponse => {
	return {
		type: "KITCHEN_DELETED",
		payload: {
			name: "new KITCHEN",
		},
	};
};
export const handleModifiedVote = (payload: unknown): WebSocketResponse => {
	return {
		type: "VOTES_UPDATED",
		payload: {
			name: "new KITCHEN",
		},
	};
};

export const handleMessage = (message: string): WebSocketResponse => {
	// el message debe validarse que sea el tipo que a JSON.parse "le gusta"
	// sino se romperá. El message es un string que está serializando a un obj
	// pq solo puedo enviar string, por eso hago un stringify en el server y ahora un parse

	try {
		const jsonData: WebSocketMessage = JSON.parse(message);
		console.log("un message", message);
		// TODO validar objeto json

		const { type, payload } = jsonData;

		switch (type) {
			case "ADD_KITCHEN_TYPE":
				return handleaddKitchen(payload);

			case "UPDATE_KITCHEN_TYPE":
				return handleUpdateKitchen(payload);

			case "DELETE_KITCHEN_TYPE":
				return handleDeleteKitchen(payload);

			case "DECREMENT_VOTE":
				return handleModifiedVote(payload);

			case "INCREMENT_VOTE":
				return handleModifiedVote(payload);

			default:
				return createErrorResponse(`Unknown message type: "${type}"`);
		}
	} catch (error) {
		console.error("invalid message", error);
		return createErrorResponse(`Validation error: ${error}`);
	}
};
