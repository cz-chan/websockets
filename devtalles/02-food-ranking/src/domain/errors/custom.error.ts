// import type { KITCHENS } from "../types/kitchen/kitchen.type.ts";
import type { UUIDType } from "../types/uuid/uuid.type.ts";

export type ErrorCode =
	| "INVALID_JSON"
	| "INVALID_PAYLOAD"
	| "UNKNOWN_MESSAGE_TYPE"
	| "KITCHEN_ALREADY_EXISTS"
	| "KITCHEN_NOT_FOUND"
	| "INTERNAL_ERROR"
	| "INVALID_VOTE";

export class CustomError extends Error {
	/*
  se puede hacer privado el constructor para que solo se pueda mandar 
	los mensajes e instancias desde los métodos estáticos

	A TENER EN CUENTA: 
	como estoy construyendo algo con WebSockets, no son peticiones http
	por lo que los statusCode no hace nada más allá de informar al cliente
	(frontend) de qué error ha cometido pero solo si está en el payload
	*/
	private constructor(
		public readonly code: ErrorCode,
		message: string,
	) {
		super(message);
		this.name = "CustomError";
	}

	static invalidPayload(message: string) {
		return new CustomError("INVALID_PAYLOAD", message);
	}
	static kitchenAlreadyExists(name: string) {
		// static kitchenAlreadyExists(name: KITCHENS) {
		return new CustomError(
			"KITCHEN_ALREADY_EXISTS",
			`kitchen ${name} already exists`,
		);
	}
	static kitchenNotFound(id: UUIDType) {
		return new CustomError("KITCHEN_NOT_FOUND", `kitchen ${id} not found`);
	}
	static votesCannotBeNegative(id: UUIDType) {
		return new CustomError("INVALID_VOTE", `votes can not be lower than 0`);
	}
	static internal() {
		return new CustomError("INTERNAL_ERROR", "something went wrong");
	}
}
