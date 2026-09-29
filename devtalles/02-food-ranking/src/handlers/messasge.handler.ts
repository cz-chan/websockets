import { AddKitchenDTO } from "../domain/dtos/add-kitchen.dto.ts";
import { RemoveKitchenDTO } from "../domain/dtos/remove-kitchen.dto.ts";
import { UpdateKitchenDTO } from "../domain/dtos/update-kitchen.dto.ts";
import { UpdatedKitchenVotesDTO } from "../domain/dtos/vote-kitchen.dto.ts";
import { CustomError } from "../domain/errors/custom.error.ts";
import {
	messageSchema,
	type MessageParsed,
} from "../domain/schemas/ws-message.schema.ts";
import type {
	VoteMessageType,
	WebSocketMessage,
} from "../domain/types/websockets/ws-message.type.ts";
import type { WebSocketResponse } from "../domain/types/websockets/ws-response.type.ts";
import { KitchenService } from "../services/kitchen.service.ts";

const createErrorResponse = (error: string): WebSocketResponse => {
	return {
		type: "ERROR",
		payload: { error: error },
	};
};

// handlers específicos
export const handleAddKitchen = (
	payload: MessageParsed["payload"], // validación del payload para que no tenga any
	service: KitchenService,
): WebSocketResponse => {
	if (!payload?.name || !payload?.color || !payload.borderColor) {
		return createErrorResponse("Name, color and borderColor are required");
	}
	if (!payload.id) {
		return createErrorResponse("kitchen id is required");
	}

	// como tengo creado el dto, que es para validar el payload, lo creo aquí
	const [error, addKitchenDto] = AddKitchenDTO.create(payload);

	if (!addKitchenDto) throw CustomError.invalidPayload(error!);

	// if (!payload.name || !payload.color || !payload.borderColor) {
	// 	throw CustomError.invalidPayload(
	// 		"Name, color and borderColor are required",
	// 	);
	// }

	const newKitchen = service.addkitchen(addKitchenDto);

	return {
		type: "KITCHEN_ADDED",
		payload: {
			message: "kitchen added",
			newKitchen,
		},
	};
};

export const handleGetKitchens = (
	service: KitchenService,
	// no tiene payload porque no hay datos que enviar en el, es un get
): WebSocketResponse => {
	return {
		type: "KITCHEN_LIST",
		payload: service.getAll(),
	};
};

export const handleUpdateKitchen = (
	payload: MessageParsed["payload"], // validación del payload para que no tenga any
	service: KitchenService,
): WebSocketResponse => {
	if (!payload?.id) {
		return createErrorResponse("kitchen id is required");
	}

	const [error, updateKitchenDto] = UpdateKitchenDTO.create(payload);

	if (!updateKitchenDto) throw CustomError.invalidPayload(error!);

	const kitchenUpdated = service.updateKitchen(updateKitchenDto);

	return {
		type: "KITCHEN_UPDATED",
		payload: {
			message: "kitchen updated",
			kitchenUpdated,
		},
	};
};

export const handleDeleteKitchen = (
	payload: MessageParsed["payload"], // validación del payload para que no tenga any
	service: KitchenService,
): WebSocketResponse => {
	if (!payload?.id) {
		return createErrorResponse("kitchen id is required");
	}

	const [error, removeKitchenDto] = RemoveKitchenDTO.create(payload);

	if (!removeKitchenDto) throw CustomError.invalidPayload(error!);

	const kitchenRemuved = service.removeKitchen(removeKitchenDto);

	return {
		type: "KITCHEN_DELETED",
		payload: {
			message: "Kitchen removed",
			kitchenRemuved,
		},
	};
};

export const handleModifiedVote = (
	payload: MessageParsed["payload"], // validación del payload para que no tenga any
	service: KitchenService,
	voteType: VoteMessageType, // para no duplicar increase o decrease
): WebSocketResponse => {
	if (!payload?.id) {
		return createErrorResponse("kitchen id is required");
	}

	const [error, updatedKitchenVotesDto] =
		UpdatedKitchenVotesDTO.create(payload);

	if (!updatedKitchenVotesDto) throw CustomError.invalidPayload(error!);

	const kitchen =
		voteType === "INCREMENT_VOTE"
			? service.incrementVote(updatedKitchenVotesDto)
			: service.dicrementVote(updatedKitchenVotesDto);

	return {
		type: "VOTES_UPDATED",
		payload: {
			message: "votes updated",
			kitchen,
		},
	};
};

//
// recibo el service por parámetro (inyección de dependencias) porque:
// - getAll() usa this.KitchenStore, que solo existe en una INSTANCIA (lo pone el constructor),
//   no en la clase ni en el prototype -> KitchenService.prototype.getAll() rompe en runtime
// - no puedo crearla aquí: tendría otro store distinto y no vería los datos de los demás
// - no la importo como global: sería una dependencia oculta y los tests compartirían estado
// - la crea UNA vez server.ts (composition root) y me la pasa -> la firma dice lo que necesito

export const handleMessage = (
	message: string,
	service: KitchenService,
): WebSocketResponse => {
	// el message debe validarse que sea el tipo que a JSON.parse "le gusta"
	// sino se romperá. El message es un string que está serializando a un obj
	// pq solo puedo enviar string, por eso hago un stringify en el server y ahora un parse

	try {
		const jsonData: WebSocketMessage = JSON.parse(message);
		console.log("un message", message);
		// TODO validar objeto json

		// el safeParse DA un erro pero NO LANZA un error
		const parsedResolve = messageSchema.safeParse(jsonData);

		if (!parsedResolve.success) {
			console.log(parsedResolve.error);

			const errorMessage = parsedResolve.error.issues
				.map((issue) => issue.message)
				.join(", ");

			return createErrorResponse(`Validation error ${errorMessage}`);
		}

		// tipado estricto
		const { type, payload } = parsedResolve.data;

		switch (type) {
			case "GET_KITCHENS":
				return handleGetKitchens(service);

			case "ADD_KITCHEN":
				return handleAddKitchen(payload, service);

			case "UPDATE_KITCHEN":
				return handleUpdateKitchen(payload, service);

			case "DELETE_KITCHEN":
				return handleDeleteKitchen(payload, service);

			case "DECREMENT_VOTE":
				return handleModifiedVote(payload, service, type);

			case "INCREMENT_VOTE":
				return handleModifiedVote(payload, service, type);

			default:
				return createErrorResponse(`Unknown message type: "${type}"`);
		}
	} catch (error) {
		console.error("invalid message", error);
		return createErrorResponse(`Validation error: ${error}`);
	}
};
