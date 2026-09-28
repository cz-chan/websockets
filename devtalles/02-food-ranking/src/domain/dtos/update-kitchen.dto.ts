import { isKitchen } from "../types/kitchen/is-kitchen.validator.ts";
import { isUUID } from "../types/uuid/is-uuid.validator.ts";
import type { KITCHENS } from "../types/kitchen/kitchen.type.ts";
import type { UUIDType } from "../types/uuid/uuid.type.ts";

export interface UpdateKitchenFields {
	name?: KITCHENS;
	color?: string;
	borderColor?: string;
}

export class UpdateKitchenDTO {
	public readonly id: UUIDType;
	public readonly kitchenUpdate: Readonly<UpdateKitchenFields>;

	private constructor(id: UUIDType, kitchenUpdate: UpdateKitchenFields) {
		this.id = id;
		this.kitchenUpdate = kitchenUpdate;
	}

	static create(payload: unknown): [string?, UpdateKitchenDTO?] {
		if (typeof payload !== "object" || payload === null)
			return ["payload must be an object"];

		const { id, kitchenUpdate } = payload as Record<string, unknown>;

		if (!isUUID(id)) return ["invalid id"];

		if (typeof kitchenUpdate !== "object" || kitchenUpdate === null)
			return ["the kitchen update must be an object"];

		// const { name, color, borderColor } = kitchenUpdate as UpdateKitchenFields;
		// no puede ser un as UpdateKitchenFields porque estoy aún validando, no se si es verdad o no
		const { name, color, borderColor } = kitchenUpdate as Record<
			string,
			unknown
		>;
		if (name !== undefined && !isKitchen(name)) return ["invalid kitchen name"];
		if (
			color !== undefined &&
			(typeof color !== "string" || color.trim() === "")
		)
			return ["invalid color. must be a string"];
		if (
			borderColor !== undefined &&
			(typeof borderColor !== "string" || borderColor.trim() === "")
		)
			return ["invalid borderColor. must be a string"];

		// solo se añade lo que ha venido -> sin claves undefined sino, tal cual estaba
		const update: UpdateKitchenFields = {};
		if (name !== undefined) update.name = name;
		if (color !== undefined) update.color = color;
		if (borderColor !== undefined) update.borderColor = borderColor;

		// si se hace un update pero kitchenUpdate está vacío, o todas son undefined, no debería hacer nada
		if (Object.keys(update).length === 0)
			return [
				"at least one field (name, color, borderColor) is required to update the kitchen",
			];

		return [undefined, new UpdateKitchenDTO(id, update)];
	}
}
