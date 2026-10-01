import {
	messageSchema,
	type ClientRegisterPayload,
} from "../schemas/websocket-message.schema";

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

export const handleGetClients = (): HandleResult => {
	return {
		personal: [
			{
				type: "CLIENT_STATE",
				payload: [],
			},
		],
		broadcast: [],
	};
};
export const handleClienRegister = (
	clientId: string,
	payload: ClientRegisterPayload,
): HandleResult => {
	return {
		personal: [],
		broadcast: [
			{
				type: "CLIENT_JOINED",
				payload: {
					color: payload.color,
					clientId: clientId,
					coords: payload.coords,
					name: payload.name,
					updatedAt: 999,
				},
			},
		],
	};
};
export const handleClientmoved = (
	clientId: string,
	payload: unknown,
): HandleResult => {
	return {
		personal: [],
		broadcast: [],
	};
};

//! General Handler o controlador general
// este handleMessage controla aquello que queremos mandar a la persona y broadcastear
export const handleMessage = (
	clientId: string,
	rawMessage: string,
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
				return handleGetClients();

			case "CLIENT_REGISTER":
				return handleClienRegister(clientId, payload);

			case "CLIENT_MUVING":
				return handleClientmoved(clientId, payload);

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
