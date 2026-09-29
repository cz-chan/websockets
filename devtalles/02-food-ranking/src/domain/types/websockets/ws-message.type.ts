// para no tener duplicados los handles de update votes lo que le paso es un type con el Extact
export type VoteMessageType = Extract<
	MessageType,
	"INCREMENT_VOTE" | "DECREMENT_VOTE"
>;

export interface WebSocketMessage {
	type: MessageType;
	payload: unknown;
}
// TODO: message payload

export const MESSAGE_TYPES = [
	"GET_KITCHENS",
	"ADD_KITCHEN",
	"UPDATE_KITCHEN",
	"DELETE_KITCHEN",
	"INCREMENT_VOTE",
	"DECREMENT_VOTE",
] as const;

export type MessageType = (typeof MESSAGE_TYPES)[number];
