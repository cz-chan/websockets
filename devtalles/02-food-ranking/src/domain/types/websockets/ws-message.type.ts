export interface WebSocketMessage {
	type: MessageType;
	payload: unknown;
}
// TODO: message payload

export type MessageType =
	| "GET_KITCHENS"
	| "ADD_KITCHEN"
	| "UPDATE_KITCHEN"
	| "DELETE_KITCHEN"
	| "INCREMENT_VOTE"
	| "DECREMENT_VOTE";
