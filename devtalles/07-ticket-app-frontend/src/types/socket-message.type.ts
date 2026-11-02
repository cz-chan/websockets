/**
 * esto son los tipos de mensajes que recibe y envia el wss.
 * OJO deben ser los mismos para el frontend que el backend por eso
 * este archivo lo he copiado del 06-ticket-app-backend/src/types/index.ts
 *
 * si no son los mismos o hay errores, dará un error porque no estarás
 * observando lo mismo
 */

import type { Ticket } from "./ticket";

// mensajes que el cliente puede enviar al servidor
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

// mensaje que el servidor le envia al cliente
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

// este es el payload que va a recibir el store
export interface QueueMessageState {
	lastTicketNumbers: {
		A: number;
		P: number;
	};
	pendingTotal: {
		normal: number;
		preferential: number;
		combined: number;
	};
	activeByDesk: Record<number, Ticket | undefined>;
	recentlyServed: Ticket[]; // últimos 8 servidos
}
