export interface WebSocketMessage {
	type: MessageType;
	payload: unknown;
}
// TODO: message payload

export type MessageType =
	| "GET_KITCHENS"
	| "ADD_KITCHEN_TYPE"
	| "UPDATE_KITCHEN_TYPE"
	| "DELETE_KITCHEN_TYPE"
	| "INCREMENT_VOTE"
	| "DECREMENT_VOTE";
