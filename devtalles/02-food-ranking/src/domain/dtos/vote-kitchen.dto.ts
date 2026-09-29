import { isUUID } from "../types/uuid/is-uuid.validator.ts";
import type { UUIDType } from "../types/uuid/uuid.type.ts";

export class UpdatedKitchenVotesDTO {
	public readonly id: UUIDType;

	// hago el constructor privado apra siempre pasar por el método
	private constructor(id: UUIDType) {
		this.id = id;
	}

	/*
	recibo el payload entero (unknown) y no el id suelto porque el cliente manda { id }
  como objeto si recibiera solo el id, el handler tendría que hacer payload.id SIN validar
  y se rompería si el payload es null. así toda la validación de la forma vive aquí
	 */
	static create(payload: unknown): [string?, UpdatedKitchenVotesDTO?] {
		if (typeof payload !== "object" || payload === null)
			return ["payload must be an object"];

		const { id } = payload as Record<string, unknown>;

		if (!isUUID(id)) return ["invalid id"];

		return [undefined, new UpdatedKitchenVotesDTO(id)];
	}
}
