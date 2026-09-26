/**
 * como buena práctica en TS e interfaces, lo primero que se escribe en este
 * tipo de archivos son las interfaces generales y después los tipos o dependencias
 * de esta interfaz principal
 */

export interface WebSocketResponse {
	type: ResponseType;
	payload: unknown;
}

export type ResponseType =
	| "FOODS_LIST"
	| "FOOD_ADDED"
	| "FOOD_UPDATED"
	| "FOOD_DELETED"
	| "VOTES_UPDATED"
	| "ERROR";

// TODO: RESPONSE PAYLOAD
