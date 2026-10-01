import { KitchenStore } from "../store/kitchen.store.ts";
import type { KitchenType } from "../domain/types/kitchen/kitchen.type.ts";
import { generateUUID } from "../utils/uuid/generate-uuid.ts";
import { AddKitchenDTO } from "../domain/dtos/add-kitchen.dto.ts";
import { CustomError } from "../domain/errors/custom.error.ts";
import type { UpdateKitchenDTO } from "../domain/dtos/update-kitchen.dto.ts";
import type { RemoveKitchenDTO } from "../domain/dtos/remove-kitchen.dto.ts";
import type { UpdatedKitchenVotesDTO } from "../domain/dtos/vote-kitchen.dto.ts";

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

	public addkitchen(kitchenDto: AddKitchenDTO): KitchenType {
		// valido que no pueda enviar una cocina que ya existe
		if (this.KitchenStore.findByName(kitchenDto.name))
			throw CustomError.kitchenAlreadyExists(kitchenDto.name);

		const newKitchen: KitchenType = {
			/**
			 * tanto el id como los votes los creo aquí y no los paso por el dto
			 * porque podrían ser corruptos al momento de ser creados
			 */
			id: generateUUID(),
			votes: 0,
			name: kitchenDto.name,
			color: kitchenDto.color,
			borderColor: kitchenDto.borderColor,
		};

		this.KitchenStore.addKitchen(newKitchen);
		return newKitchen;
	}

	public updateKitchen(kitchenDto: UpdateKitchenDTO): KitchenType {
		const { id, kitchenUpdate } = kitchenDto;
		// const { id, kitchenUpdate } = kitchenDto;

		// validamos si existe ese id de la kitchen
		const kitchen = this.KitchenStore.findById(id);
		if (!kitchen) {
			throw CustomError.kitchenNotFound(id);
		}

		// validamos que si se cambia el nombre, no sea por uno que ya existe
		if (kitchenUpdate.name !== undefined) {
			const sameName = this.KitchenStore.findByName(kitchenUpdate.name);
			if (sameName && sameName.id !== id)
				throw CustomError.kitchenAlreadyExists(kitchenUpdate.name);
		}
		// if (kitchenUpdate.name !== undefined) {
		// 	const sameName = this.KitchenStore.findByName(kitchenUpdate.name);
		// 	if (sameName && sameName.id !== id)
		// 		throw CustomError.kitchenAlreadyExists(kitchenUpdate.name);
		// }

		// le mandas la ejecución al .store con el id y el update
		// const updated = this.KitchenStore.updateKitchen(id, kitchenUpdate);
		const updated = this.KitchenStore.updateKitchen(id, kitchenUpdate);
		if (!updated) throw CustomError.kitchenNotFound(id);

		return updated;

		/*
		las modificaciones que hagas siempre van a afectar al store que tienes porque
		estás pasandolos todos por referencia: this.state.kitchen. ... en el .store.ts

		'pasar por referencia' significa que una función no recibe una copia del dato, 
		sino una forma de llegar al mismo dato original. Si la función lo modifica, 
		el cambio se ve fuera por eso el cambio se hace en el store y no aquí
		 */

		// const update = kitchenDto.kitchenUpdate;

		// if (update.name !== undefined) {
		// 	kitchen.name = update.name;
		// }
		// if (update.color !== undefined) {
		// 	kitchen.color = update.color;
		// }
		// if (update.borderColor !== undefined) {
		// 	kitchen.borderColor = update.borderColor;
		// }
		// esto de arriba no debo hacerlo porque estoy modificando el objeto desde el service y esto
		// lo debe hacer (y ya lo hace) el kitchen.store
	}

	public removeKitchen(kitchenDto: RemoveKitchenDTO) {
		const { id } = kitchenDto;
		const kitchen = this.KitchenStore.findById(id);

		// compruebo si existe antes de borrar nada
		if (!kitchen) throw CustomError.kitchenNotFound(id);

		this.KitchenStore.removeKitchen(id);

		// no puedo devolver un string proque llegaría un "[object Object]"
		// return `the kitchen "${kitchen}" was deleted successfuly`;
		return kitchen;
	}

	public incrementVote(kitchenDto: UpdatedKitchenVotesDTO): KitchenType {
		const { id } = kitchenDto;
		const kitchen = this.KitchenStore.findById(id);

		if (!kitchen) throw CustomError.kitchenNotFound(id);

		kitchen.votes += 1;

		return kitchen;
	}

	public dicrementVote(kitchenDto: UpdatedKitchenVotesDTO): KitchenType {
		const { id } = kitchenDto;
		const kitchen = this.KitchenStore.findById(id);

		if (!kitchen) throw CustomError.kitchenNotFound(id);

		if (kitchen.votes <= 0) throw CustomError.votesCannotBeNegative(id);
		kitchen.votes -= 1;

		kitchen.votes -= 1;

		return kitchen;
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
