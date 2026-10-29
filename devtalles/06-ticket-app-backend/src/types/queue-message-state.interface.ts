import type { Ticket } from "./ticket.interface";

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
