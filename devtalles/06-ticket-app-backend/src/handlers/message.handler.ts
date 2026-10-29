/*
	el handler es la capa intermedia entre el protocolo (websocket) y la lógica de la app.

	recibe el mensaje en crudo que le pasa el server, lo parsea y lo valida con el schema.
	según su `type`, llama al método correspondiente del service.

	con lo que devuelve el service construye los mensajes de respuesta y los separa en:
		- personal: solo para el cliente que envió el mensaje
		- broadcast: para todos los clientes conectados

	no envía nada (eso lo hace el server), no contiene reglas de negocio (eso es del service)
	y no toca el estado (eso es del store).

	aclaraciones para mí:

		este message.handler es el mensajero. relacionar el type que envía el cliente con el type 
		de respuesta. lo que hace es conectar el tipo de mensaje que manda el servidor con el tipo 
		de mensaje que debería recibir el cliente y que está relacionado con ese mensaje.
			por ejemplo: si el cliente envía un CREATE_TICKET con lo que eso lleva asociado (la creación
			del ticket a través del ticket.service y los datos necesarios para su creación), 
			el server tiene que responder un TICKET_CREATED y devolverle la data que está esperando el 
			clinte, que en este caso sería un payload sería el ticket que se ha creado
	
		por lo que el switch sería algo como: en el caso de que el servidor reciba un CREATE_TICKET
		por parte del cliente, el servidor debe responedr con el caso de TICKET_CREATED, dándole al 
		cliente lo que está pidiendo, es decir, un nuevo ticket y es el server es el que muestra este
		nuevo ticket a todos y a él mismo
*/

import { messageSchema } from "../schemas/websocket-message.schema.ts";
import { TicketQueueService } from "../services/ticket-queue.service.ts";

import type { ClientMessage, HandleResult, ServerMessage } from "../types";
import type { TicketPrefix } from "../types/ticket.interface.ts";

export const createErrorMessage = (error: string): ServerMessage => {
	return {
		type: "ERROR",
		payload: { error: error },
	};
};

// cascarón para no repetirlo siempre
export const createEmptyResponse = (): HandleResult => {
	return {
		personal: [],
		broadcast: [],
	};
};

export const createQueueStateMessage = (
	queueService: TicketQueueService,
): ServerMessage => {
	return {
		type: "QUEUE_STATE",
		payload: {
			state: queueService.getState(),
		},
	};
};

// reset de los tickets
export const createResetQueueMessage = (
	queueService: TicketQueueService,
): ServerMessage => {
	// la clace está aquí: necesito hacer el reset del queueService aquí para poder devolver
	// el state LIMPIO
	queueService.reset();

	return {
		type: "QUEUE_STATE",
		payload: {
			// teine que ser el getState() porque necesito que retorne un QueueMessageState
			// y no un rest() porque devuelve void
			state: queueService.getState(),
		},
	};
};

// función para crear un nuevo ticket
export const createNewTicketMessage = (
	queueService: TicketQueueService,
	isPreferential: boolean,
): ServerMessage => {
	/*
		en este caso CREATE_TICKET a parte del servicio necesito el prefix pero 
		solo lo tendría si es el cado de CREATE_TICKE (estoy aquí, así que sí)
		y es algo que manda el CLIENTE en la data, no me lo puedo inventar yo
		por lo qeu necesito recuperarlo del payload (sería lo único que viene en él)
	*/
	const prefix: TicketPrefix = isPreferential ? "P" : "A";
	const newTicket = queueService.createTicket(prefix);

	return {
		type: "TICKET_CREATED",
		payload: {
			ticket: newTicket,
		},
	};
};

// esta es la función para asignar un ticket a una mesa
export const newRequestToDeskTicket = (
	queueService: TicketQueueService,
	deskNumber: number,
	forceNormalTicket: boolean,
): ServerMessage => {
	const assignedTicket = queueService.assignNextTicket(
		deskNumber,
		forceNormalTicket,
	);

	// si es undefined es porque no quedan tickets por lo que el type pasa de NEXT_... a QUEUE_EMPTY
	if (!assignedTicket)
		return {
			type: "QUEUE_EMPTY",
		};

	return {
		type: "NEXT_TICKET_ASSIGNED",
		payload: {
			ticket: assignedTicket,
		},
	};
};

//! General Handler o controlador general de todos los mensajes de la app
export const handleMessage = (
	message: string,
	service: TicketQueueService,
): HandleResult => {
	try {
		// la data que recibo del cliente es de tipo ClientMessage, es decir, algo que el server espera
		// no hace falta validarla con jsonData: ClientMessage porque ya haces el parsedResult y sería
		// una promesa que le pasas a ts para que no se queje, no porque sea verdad en este punto
		const jsonData = JSON.parse(message);
		const parsedResult = messageSchema.safeParse(jsonData);

		const response = createEmptyResponse();

		if (!parsedResult.success) {
			console.log(parsedResult.error);
			const errorMessage = parsedResult.error.issues
				.map((issue) => issue.message)
				.join(", ");

			response.personal.push(
				createErrorMessage(`Validation error ${errorMessage}`),
			);

			return response;
		}

		const { type } = parsedResult.data;

		switch (type) {
			case "CREATE_TICKET":
				/*
					la pregunta es: cuando creo un ticket, a quién debo informar? a todos o 
					al usuario?
						dependerá no? si lo muestro en la pantalla sería a todos pero 
						también quiero qeu sea al usuario único para que sepa que se ha
						creado exitosamente -> yo lo haría así
				*/
				const isPreferential = parsedResult.data.payload.isPreferential;

				const newTicket = createNewTicketMessage(service, isPreferential);

				response.personal.push(newTicket);

				// necesito enviar tanto a una persona concreta como a todos que el estado se ha actualizado
				// y que hay un nuevo ticket
				response.personal.push(createQueueStateMessage(service));
				response.broadcast.push(createQueueStateMessage(service));

				return response;

			case "GET_STATE":
				const stateMessage = createQueueStateMessage(service);
				response.personal.push(stateMessage);
				return response;

			case "REQUEST_NEXT_TICKET":
				const { deskNumber, forceNormalTicket } = parsedResult.data.payload;

				const newRequestedTicket = newRequestToDeskTicket(
					service,
					deskNumber,
					forceNormalTicket,
				);

				// necesito hacer esta comprobación porque si es EMPTY, tengo que decirle al cliente
				// que espere porque la cola está vacia
				//! esto no haría falta porqe ya he hecho la validación arriba del QUEUE_EMPTY
				// if (newRequestedTicket.type === "QUEUE_EMPTY") {
				// 	response.personal.push(newRequestedTicket);
				// 	return response;
				// }

				/*
					pregunta: aquí a quíen debería avisar?

						debería ser a todos, ya que lo que quiero es mostrarlo en la pantalla
						para que todos lo puedan ver, no? y además a el cliente único mismo
				*/

				// response.broadcast.push(newRequestedTicket); // es un nuevo estado, no un ticket solo
				response.personal.push(newRequestedTicket); // este igual pero tb el nuevo a la persona
				response.personal.push(createQueueStateMessage(service));
				response.broadcast.push(createQueueStateMessage(service));

				return response;

			case "RESET_QUEUE":
				const resetMessage = createResetQueueMessage(service);

				/*
					necesito enviarlos a ambos porqeu al hacer el ws.send y el ws.publish le puedan llegar
					a ambos. a todos y a la persona en concreto
				*/
				response.personal.push(resetMessage);
				response.broadcast.push(resetMessage);

				return response;

			default:
				return {
					personal: [createErrorMessage(`Unknown message type: ${type}`)],
					broadcast: [],
				};
		}
	} catch (error) {
		return {
			personal: [createErrorMessage(`Unknown type`)],
			broadcast: [],
		};
	}
};
