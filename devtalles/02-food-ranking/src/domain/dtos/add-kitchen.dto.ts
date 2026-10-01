// import { isKitchen } from "../types/kitchen/is-kitchen.validator.ts";
// import type { KITCHENS } from "../types/kitchen/kitchen.type.ts";

export class AddKitchenDTO {
	// ojo que tiene qeu ser public y no private, sino nadie fuera de la clase puede leerlo
	public readonly name: string;
	// public readonly name: KITCHENS;
	public readonly color: string;
	public readonly borderColor: string;

	/**
	 * tanto el id como el votes están comentados porque este dto lo que valuda
	 * es QUÉ ES LO QUE ENTRA DESDE FUERA (lado cliente). Si dejo que el user,
	 * o el cliente, mande tanto los votos como el id, aunque esté infiriendo los
	 * tipos que deben ser, puede llegar a corrompenser porque puede enviar tantos
	 * votos como quiera e inventarse el id (con la firma UUID) a la hora de crear
	 * una cocina por lo que en el dto solo valido aquello necesario que sí puede
	 * "inventarse" mientras que el id debería llegar desde el backend en el momento
	 * que se crea y el votos inicializarlo desde el food.service.ts en 0
	 */

	// public readonly votes: number;
	// public readonly id: UUIDType;

	private constructor(
		// id: UUIDType, // el id no debería venir desde un cliente, nunca. siempre server
		// votes?: number,

		// name: KITCHENS,
		name: string,
		color: string,
		borderColor: string,
	) {
		// this.id = id;
		// this.votes = votes ?? 0;

		this.name = name;
		this.color = color;
		this.borderColor = borderColor;
	}

	static create(payload: unknown): [string?, AddKitchenDTO?] {
		if (typeof payload !== "object" || payload === null)
			return ["payload must be an object"];

		const { name, color, borderColor } = payload as Record<string, unknown>;

		// validaciones de los campos
		// if (!isKitchen(name)) return ["invalid kitchen", undefined];
		if (typeof name !== "string" || name.trim() === "")
			return ["invalid kitchen name", undefined];
		if (typeof color !== "string") return ["color must be a string", undefined];
		if (typeof borderColor !== "string")
			return ["borderColor must be a string", undefined];

		// no debería venir porque siempre se empueza como 0 y es opcional, si hago la validación,
		// estoy diciendo que tiene que venir si o si
		// if (typeof votes !== "number") return ["votes must be a number", undefined];

		// if (!isUUID(id)) return ["invalid id", undefined];

		return [
			undefined,
			new AddKitchenDTO(
				// name.trim().toUpperCase(),  // hacer trim de esta manera da problemas para escribir espacios
				name.toUpperCase(),
				color,
				borderColor,
			),
		];
	}
}
