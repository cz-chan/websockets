import type { TicketPrefix } from "../types/ticket.interface";

// esto formatea el ticket para que el id sea A-001 o P-003...
export const formatTicket = (prefix: TicketPrefix, ticketNumber: number) => {
	return `${prefix}-${String(ticketNumber).padStart(3, "0")}`;
};
