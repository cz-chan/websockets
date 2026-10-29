/*
	una store la capa que contiene el estado de la aplicación y expone 
	las operaciones para leerlo y modificarlo. Su única responsabilidad 
	es mantener esos datos correctos y consistentes. No conoce reglas 
	de negocio ni a quién usa sus métodos, ni cómo llegan las peticiones.
	Es la capa que se sustituye si cambia la forma de almacenar los datos 
	(memoria, base de datos…).

	la diferencia con el service, es que el service conoce los casos de uso,
	sabe qué hace falta y cómo se deben usar y combinarlos muentras que la store
	solo maneja datos
*/

import type { QueueMessageState } from "../types/queue-message-state.interface.ts";
import type { Ticket, TicketPrefix } from "../types/ticket.interface.ts";
import { formatTicket } from "../utils/format-ticket-id.ts";

// esta interfaz no es la data que se le podría enviar al cliente que pide el estado de los tickets
// porque solo le interesa los 8 últimos, no todos
interface QueueStoreState {
	/*
		esta interfaz se podría llevar a una db para hacer la creación de las tablas allí
		como ejercicio voy a hacer cómo sería la inserción de esta interfaz en una sql db.

		lo primero que tendríamos que hacer sería crear las distintas tablas que componen la db.
		hay 3:

			- desk:
				columnas y tipos: 		
					id      INTEGER PRIMARY KEY,
					number  INTEGER NOT NULL UNIQUE,        -- el número pintado en la ventanilla
					name    TEXT

			- ticket_types:
				columnas y tipos:
					prefix       TEXT PRIMARY KEY,          -- 'A', 'P'
					name         TEXT NOT NULL,
					priority     INTEGER NOT NULL,
					last_number  INTEGER NOT NULL DEFAULT 0

			- tickets
				columnas y tipos:
					id           INTEGER PRIMARY KEY AUTOINCREMENT,
					prefix       TEXT NOT NULL REFERENCES ticket_types(prefix),   -- FK
					number       INTEGER NOT NULL,
					status       TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','serving','done')),
					desk_id      INTEGER REFERENCES desks(id), -- FK (puede ser NULL)
					created_at   TIMESTAMP NOT NULL,
					called_at    TIMESTAMP,
					finished_at  TIMESTAMP,
					UNIQUE (prefix, number)
					
					*/

	lastTicketNumber: {
		A: number;
		P: number;
	};
	pending: {
		normal: Ticket[];
		preferential: Ticket[];
	};

	activeByDesk: Record<number, Ticket | undefined>;
	recentlyServed: Ticket[];
}

// antes la clase usaba por dentro VARIABLES, formatTicket y Date.now sin que se viera
// desde fuera (dependencias ocultas) -> difícil de testear. ahora se inyectan por el
// constructor (formatId y now tienen valor por defecto).
// ojo: los campos (como `state`) se inicializan ANTES del cuerpo del constructor,
// estén escritos donde estén en la clase.
interface TicketQueueStoreOptions {
	maxRecentlyServed: number;
	formatId?: (prefix: TicketPrefix, ticketNumb: number) => string;
	now?: () => number;
}

const createInitialState = (): QueueStoreState => ({
	activeByDesk: {},
	lastTicketNumber: { A: 0, P: 0 },
	pending: { normal: [], preferential: [] },
	recentlyServed: [],
});

export class TicketQueueStore {
	private readonly maxTicketServed: number;
	private readonly formatId: (prefix: TicketPrefix, n: number) => string;
	private readonly now: () => number;

	constructor({
		maxRecentlyServed,
		formatId = formatTicket,
		now = Date.now,
	}: TicketQueueStoreOptions) {
		this.maxTicketServed = maxRecentlyServed;
		this.formatId = formatId;
		this.now = now;
	}

	// inicializamos el state en "0" que se va a llamar cada cez que se haga un new...
	private state = createInitialState();

	// podríamos regresar el state pero sería demasiado. y el getState necesita algo más específico
	getState(): QueueMessageState {
		const { activeByDesk, lastTicketNumber, pending, recentlyServed } =
			this.state;

		const countPendingNormalTickets = pending.normal.length;
		const countPendingPreferentialTickets = pending.preferential.length;
		const totalTicketsPending =
			countPendingNormalTickets + countPendingPreferentialTickets;

		return {
			// hacemos una copia {...} para evitar posibles problemas
			activeByDesk: { ...activeByDesk },
			lastTicketNumbers: { ...lastTicketNumber },
			pendingTotal: {
				normal: countPendingNormalTickets,
				preferential: countPendingPreferentialTickets,
				combined: totalTicketsPending,
			},
			recentlyServed: [...recentlyServed],
		};
	}

	createTicket(prefix: TicketPrefix): Ticket {
		const validPref = ["A", "P"];

		if (!validPref.includes(prefix)) {
			throw new Error(`invalid prefix: ${prefix}`);
		}

		let currentNumber = this.state.lastTicketNumber[prefix] ?? 0;
		if (currentNumber >= 999) {
			currentNumber = 0;
		}

		const nextNumb = currentNumber + 1;
		// si alguien solucita el número que ya se ha solicitado, se solicita el next
		this.state.lastTicketNumber[prefix] = nextNumb;

		const newTicket: Ticket = {
			id: this.formatId(prefix, nextNumb),
			prefix: prefix,
			number: nextNumb,
			servedAt: undefined,
			deskNumber: undefined,
			createdAt: this.now(),
		};

		// guardamos los tickets que se crean en sus respectivos arrays
		if (prefix === "P") {
			this.state.pending.preferential.push(newTicket);
		} else {
			this.state.pending.normal.push(newTicket);
		}

		// creamos una copia con {...} para que las referencias sean a este nuevo obj y no al que había
		// en pending
		return { ...newTicket };
	}

	assignNextTicketToDesk(
		deskNumber: number,
		forceNormalTicket: boolean,
	): Ticket | undefined {
		// el force... es por si algún desk SOLO acepta normales, o solo acepta preferen... porque está
		// en la planta baja y no hay ascensor por ejemplo
		let ticket: Ticket | undefined = undefined;

		if (forceNormalTicket === true) {
			// cogemos el primer ticket del arreglo (al ser una queue (FirstInFirstOut) es lo que quieres,
			// sino sería el pop y sería un stack)
			ticket = this.state.pending.normal.shift(); // ojo, shift muta el array
		}

		if (!ticket) {
			ticket = this.state.pending.preferential.shift();
		}
		if (!ticket) {
			ticket = this.state.pending.normal.shift();
		}

		if (!ticket) {
			return undefined;
		}

		// creamos un nuevo ticket para evitar la sobreescritura y mutación de lo que ya existe
		// para evitar futuros posibles conflictos sobre lo que lee cada uno
		const servedTicket: Ticket = {
			...ticket,
			deskNumber,
			servedAt: this.now(),
		};

		// de esta forma ⬇️ sobreescribimos los datos (y eso no lo queremos)
		// ticket.deskNumber = deskNumber;
		// ticket.servedAt = this.now();

		// esto es para saber que el ticket X está siendo atendido por el desk Y
		this.state.activeByDesk[deskNumber] = servedTicket;
		this.pushRecentlyServed(servedTicket);

		return { ...servedTicket };
	}

	private pushRecentlyServed(ticket: Ticket): void {
		this.state.recentlyServed.push(ticket);

		if (this.state.recentlyServed.length > this.maxTicketServed) {
			this.state.recentlyServed.shift();
		}
	}

	// private pushRecentlyServed(ticket: Ticket): void {
	// 	this.state.recentlyServed.unshift(ticket);

	// 	if (this.state.recentlyServed.length > this.maxTicketServed) {
	// 		this.state.recentlyServed = this.state.recentlyServed.slice(
	// 			0,
	// 			this.maxTicketServed,
	// 		);
	// 	}
	// }

	reset() {
		this.state = createInitialState();
		// this.state = {
		// 	activeByDesk: {},
		// 	lastTicketNumber: { A: 0, P: 0 },
		// 	pending: {
		// 		normal: [],
		// 		preferential: [],
		// 	},
		// 	recentlyServed: [],
		// };
	}
}
