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
	| "KITCHEN_LIST"
	| "KITCHEN_ADDED"
	| "KITCHEN_UPDATED"
	| "KITCHEN_DELETED"
	| "VOTES_UPDATED"
	| "ERROR";

// TODO: RESPONSE PAYLOAD
