import type { WebSocketMessage } from "../types/websockets/ws-message.type";
import type { WebSocketResponse } from "../types/websockets/ws-response.type";

const createErrorResponse = (error: string): WebSocketResponse => {
	return {
		type: "ERROR",
		payload: { error: error },
	};
};

// handlers específicos
export const handleAddFood = (payload: unknown): WebSocketResponse => {
	return {
		type: "FOOD_ADDED",
		payload: {
			name: "new food",
		},
	};
};

export const handleGetFoods = (): WebSocketResponse => {
	return {
		type: "FOOD_LIST",
		payload: null,
	};
};

export const handleUpdateFood = (payload: unknown): WebSocketResponse => {
	return {
		type: "FOOD_UPDATED",
		payload: {
			name: "new food",
		},
	};
};
export const handleDeleteFood = (payload: unknown): WebSocketResponse => {
	return {
		type: "FOOD_DELETED",
		payload: {
			name: "new food",
		},
	};
};
export const handleModifiedVote = (payload: unknown): WebSocketResponse => {
	return {
		type: "VOTES_UPDATED",
		payload: {
			name: "new food",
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
			case "ADD_FOOD_TYPE":
				return handleAddFood(payload);

			case "UPDATE_FOOD_TYPE":
				return handleUpdateFood(payload);

			case "DELETE_FOOD_TYPE":
				return handleDeleteFood(payload);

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
