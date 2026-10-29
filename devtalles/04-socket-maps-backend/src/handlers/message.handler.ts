/*
	el handler es la capa intermedia entre el protocolo (websocket) y la lógica de la app.

	recibe el mensaje en crudo que le pasa el server, lo parsea y lo valida con el schema.
	según su `type`, llama al método correspondiente del service.

	con lo que devuelve el service construye los mensajes de respuesta y los separa en:
		- personal: solo para el cliente que envió el mensaje
		- broadcast: para todos los clientes conectados

	no envía nada (eso lo hace el server), no contiene reglas de negocio (eso es del service)
	y no toca el estado (eso es del store).
*/

import {
	messageSchema,
	type ClientMovePayload,
	type ClientRegisterPayload,
} from "../schemas/websocket-message.schema";
import { ClientsService } from "../service/clients.service";

import type { OutGoingWsMessage } from "../types";

interface HandleResult {
	personal: OutGoingWsMessage[];
	broadcast: OutGoingWsMessage[];
}

const createErrorResponse = (error: string): OutGoingWsMessage => {
	return {
		type: "ERROR",
		payload: { error: error },
	};
};

export const handleGetClients = (service: ClientsService): HandleResult => {
	// paso el clientsServices coo parámetros para no creaer dependencias ocultas y tenerlo todo en el service
	return {
		// un getAll suele ser un mensaje personal porque suele querer verlo el cliente que recién se conecta
		personal: [
			{
				type: "CLIENTS_STATE",
				payload: service.getAllClients(),
			},
		],
		broadcast: [],
	};
};
export const handleClienRegister = (
	clientId: string,
	payload: ClientRegisterPayload,
	service: ClientsService,
): HandleResult => {
	const newClient = service.registerClient(payload);

	if ("error" in newClient) {
		return { personal: [createErrorResponse(newClient.error)], broadcast: [] };
	}

	return {
		personal: [
			/**
			 * en el personal como tengo 2 eventos, el welcome y el client_state, este último
			 * tb está añadiendo el pripio estado de ese cliente, del conectado.
			 *
			 * Puede ser que sea útil saber dónde está el mismo pero puede ser redundante, ya que
			 * lo único que te pordría interesar es el estado de todos los clientes y no el tuyo
			 * así que se excluye con un .filter y devuele los que sean !== de su propio id
			 */
			{ type: "WELCOME", payload: newClient },
			{
				type: "CLIENTS_STATE",
				payload: service
					.getAllClients()
					.filter((client) => client.clientId !== clientId),
			},
		],
		broadcast: [
			{
				type: "CLIENT_JOINED",
				payload: newClient,
			},
		],
	};
};

export const handleClientMoved = (
	clientId: string,
	payload: ClientMovePayload,
	service: ClientsService,
): HandleResult => {
	const clientMoved = service.movedClient(clientId, payload);

	// como puede haber un error en el move lo recibe el cliente que se mueve no los demás
	if ("error" in clientMoved) {
		return {
			personal: [createErrorResponse(clientMoved.error)],
			broadcast: [],
		};
	}

	return {
		// tendría sentido mandar cuando uno mismo se ha movido? NO
		personal: [],
		broadcast: [
			{
				type: "CLIENT_MOVING",
				/*
				payload: clientMoved,
				pasar por completo el objeto al payload tiene varios problemas:
					- no coincide con la firma -> payload solo espera clientId, coords y updatedAt no el color ni name
					aunque no da problemas porque TS solo verifica propiedades de mas en obj literales. Las que no
					concuerdan las ignora
					- al ser una app donde el move es frecuente, es un evento que se va a enviar muy de seguido lo que
					implica que van a haber mucha transición mensajes. Clualquier byte que te ahorres, mejor.
				*/
				payload: {
					clientId: clientId,
					coords: clientMoved.coords,
					updatedAt: clientMoved.updatedAt,
				},
			},
		],
	};
};

// esta función no la llama el cliente (ws) proque ya se ha ido,
// la llama el server cuando detecta que se ha ido
export const handleClientLeft = (
	clientId: string,
	// payload: ClientLeftPayload,
	service: ClientsService,
): HandleResult => {
	const clientLeft = service.leftClient(clientId);

	// si no es undefined
	if (clientLeft) {
		return {
			personal: [],
			broadcast: [
				{
					type: "CLIENT_LEFT",
					payload: {
						clientId: clientId,
						name: clientLeft.name,
					},
				},
			],
		};
	}

	// si es undefined
	return {
		personal: [],
		broadcast: [],
	};

	// return {
	//  le interesa un anuncio de quien se fue a ambos porque el propio usuario puede no saber que se
	//  a ido pero perdió conexión y a todos les podría llegar a interesar quién se ha ido
	//! esto no pasa porque el cliente se fue y no va a ver nunca el mensaje
	// 	personal: [
	// 		{
	// 			type: "CLIENT_LEFT",
	// 			payload: payload,
	// 		},
	// 	],
	// 	broadcast: [
	// 		{
	// 			type: "CLIENT_LEFT",
	// 			payload: payload,
	// 		},
	// 	],
	// };
};

//! General Handler o controlador general
// este handleMessage controla aquello que queremos mandar a la persona y broadcastear
export const handleMessage = (
	clientId: string,
	rawMessage: string,
	service: ClientsService,
): HandleResult => {
	try {
		const jsonData: unknown = JSON.parse(rawMessage);
		const parsedResult = messageSchema.safeParse(jsonData);

		if (!parsedResult.success) {
			console.log(parsedResult.error);
			const errorMessage = parsedResult.error.issues
				.map((issue) => issue.message)
				.join(", ");

			return {
				broadcast: [], // no le envio nada a todo el mundo
				personal: [createErrorResponse(`Validation error ${errorMessage}`)], // se le envia a la persona
			};
		}

		const { type, payload } = parsedResult.data;

		switch (type) {
			case "GET_CLIENTS":
				return handleGetClients(service);

			case "CLIENT_REGISTER":
				return handleClienRegister(clientId, payload, service);

			case "CLIENT_MOVING":
				return handleClientMoved(clientId, payload, service);

			/*
			No es un mensaje del cliente, es un evento del ciclo de vida del socket. 
			El servidor detecta la salida con close. El cliente puede irse sin avisar 
			(cierra la pestaña, se queda sin red...).

			y Si lo mandara un cliente conectado, se borraría del store pero su socket 
			seguiría abierto lo que daría un estado inconsistente

			case "CLIENT_LEFT":
				return handleClientLeft(clientId, service);
			*/

			default: // dejamos el default por si modificas zod y añades algo
				return {
					broadcast: [],
					personal: [createErrorResponse(`Unknown message type: ${type}`)],
				};
		}
	} catch (error) {
		console.error(error); // hay se usaría un winston o manejador de logger. al user nuunca se le manda log
		return {
			broadcast: [], // no le envio nada a todo el mundo
			personal: [createErrorResponse(`Unknown error`)], // se le envia a la persona
		};
	}
};
