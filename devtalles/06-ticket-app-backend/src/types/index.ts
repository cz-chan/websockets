import type { QueueMessageState } from "./queue-message-state.interface";
import type { Ticket } from "./ticket.interface";

//! Este es el objeto que se almacena por cada cliente
export interface WebSocketData {
	clientId: string;
}

//! Este es el objeto que recibe el SERVER de parte del CLIENTE
export type ClientMessage =
	| {
			type: "GET_STATE";
			payload: unknown;
	  }
	| {
			type: "RESET_QUEUE";
	  }
	| {
			type: "CREATE_TICKET";
			payload: {
				isPreferential: boolean;
			};
	  }
	| {
			type: "REQUEST_NEXT_TICKET";
			payload: {
				deskNumber: number;
				forceNormalTicket: boolean;
			};
	  };

//! Este es el objeto que recibe el CLIENTE de parte del SERVER
export type ServerMessage =
	| {
			type: "ERROR";
			payload: { error: string };
	  }
	| {
			type: "TICKET_CREATED";
			payload: { ticket: Ticket };
	  }
	| {
			type: "NEXT_TICKET_ASSIGNED";
			payload: {
				ticket: Ticket; // puede ser o no opcional, porque si no hay, pasa a QUEUE_EMPTY
			};
	  }
	| {
			type: "QUEUE_EMPTY";
	  }
	| {
			type: "QUEUE_STATE";
			payload: { state: QueueMessageState };
	  };

export interface HandleResult {
	personal: ServerMessage[];
	boardcast: ServerMessage[];
}
