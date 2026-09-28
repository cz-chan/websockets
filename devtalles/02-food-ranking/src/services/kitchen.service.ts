import { KitchenStore } from "../store/kitchen.store";
import type {
	KITCHENS,
	KitchenType,
} from "../domain/types/kitchen/kitchen.type";
import type { UUIDType } from "../domain/types/uuid/uuid.type";
import { generateUUID } from "../utils/uuid/generate-uuid";
import { AddKitchenDTO } from "../domain/dtos/add-kitchen.dto";
import { CustomError } from "../domain/errors/custom.error";

// un service contiene las reglas de negocio (validar, votar, ordenar...). usa el store
// para leer/guardar pero no sabe cómo se guardan los datos ni sabe nada de websockets

export class KitchenService {
	private readonly KitchenStore: KitchenStore;

	constructor(KitchenStore: KitchenStore) {
		// de esta forma el KitchenService no crea un store por sí mismo sino que lo recibe
		// así evitas dependencias ocultas que un this.KitchenStore = new KitchenStore() sí tendría
		//
		// aquí es más grave que en el store: el store TIENE ESTADO (comidas y votos).
		// si cada new KitchenService() creara su propio store, habría varios arrays distintos
		// y un cliente podría votar en uno y otro leer de otro -> no vería el voto
		//
		// recibo una instancia (y no una función como el seed del store) porque aquí
		// quiero COMPARTIR el mismo store; el seed servía para GENERAR datos nuevos
		this.KitchenStore = KitchenStore;
	}

	public getAll(): KitchenType[] {
		return this.KitchenStore.getAll();
	}

	public addkitchen(kitchen: AddKitchenDTO): KitchenType {
		const newKitchen: KitchenType = {
			/**
			 * tanto el id como los votes los creo aquí y no los paso por el dto
			 * porque podrían ser corruptos al momento de ser creados
			 */
			id: generateUUID(),
			votes: 0,
			name: kitchen.name,
			color: kitchen.color,
			borderColor: kitchen.borderColor,
		};

		// valido que no pueda enviar una cocina que ya existe
		if (this.KitchenStore.findByName(kitchen.name))
			throw CustomError.kitchenAlreadyExists(kitchen.name);

		this.KitchenStore.addKitchen(newKitchen);
		return newKitchen;
	}

	public updateKitchen(
		id: UUIDType,
		updates: Partial<KitchenType>,
	): KitchenType | null {
		return null;
	}
}

/**
 * no hago "export const KitchenService = new KitchenService()" (singleton de módulo) ni un
 * private constructor + static getInstance() (singleton clásico) porque:
 * - los dos garantizan una sola instancia, pero el store se tendría que crear dentro
 *   -> la dependencia oculta vuelve
 * - quien los use accede a una instancia global que no aparece en ninguna firma
 * - en los tests todos compartirían el mismo estado
 *
 * ¿quién asegura entonces que solo haya un service? server.ts (composition root):
 * crea UNA vez el store y el service y se los pasa a quien los necesite.
 * es un "singleton por convención": se podría instanciar más veces, pero solo se hace ahí
 */
