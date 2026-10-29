export type TicketPrefix = "A" | "P";

export interface Ticket {
	readonly id: string; // A-001 o P-001...
	readonly prefix: TicketPrefix;
	readonly number: number;
	readonly deskNumber: number | undefined;
	readonly createdAt: number;
	readonly servedAt: number | undefined;
}
