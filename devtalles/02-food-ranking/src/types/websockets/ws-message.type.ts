export interface WebSocketMessage {
	type: MessageType;
	payload: unknown;
}
// TODO: message payload

export type MessageType =
	| "GET_FOODS"
	| "ADD_FOOD_TYPE"
	| "UPDATE_FOOD_TYPE"
	| "DELETE_FOOD_TYPE"
	| "INCREMENT_VOTE"
	| "DECREMENT_VOTE";
