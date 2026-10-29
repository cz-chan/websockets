/*
	un servicio es la capa que implementa los casos de uso de la aplicación, 
	es decir, las acciones que la app ofrece. Contiene las reglas de negocio: 
	decide qué se puede hacer, en qué orden y bajo qué condiciones. Para tocar los 
	datos usa el store, nunca accede al estado directamente. Tampoco conoce el 
	transporte (WebSocket, HTTP).

	la diferencia con el store es que esta store sabe qué datos hay y cómo se combinan
	pero no puede saber qué hace la app y cuándo se necesitan
*/
import type { TicketQueueStore } from "../store/ticket-queue.store";
import type { QueueMessageState } from "../types/queue-message-state.interface";
import type { Ticket, TicketPrefix } from "../types/ticket.interface";

export class TicketQueueService {
	private readonly store: TicketQueueStore;

	constructor(store: TicketQueueStore) {
		this.store = store;
	}

	getState(): QueueMessageState {
		return this.store.getState();
	}

	createTicket(prefix: TicketPrefix): Ticket {
		const ticket = this.store.createTicket(prefix);

		return ticket;
	}

	assignNextTicket(
		deskNumber: number,
		forceNormalTicket: boolean,
	): Ticket | undefined {
		return this.store.assignNextTicketToDesk(deskNumber, forceNormalTicket);
	}

	reset(): void {
		this.store.reset();
	}
}
