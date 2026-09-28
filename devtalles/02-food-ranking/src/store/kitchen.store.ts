import type {
	KITCHENS,
	KitchenType,
} from "../domain/types/kitchen/kitchen.type.ts";
import type { UUIDType } from "../domain/types/uuid/uuid.type.ts";

interface KitchenState {
	food: KitchenType[];
}

// un store solo guarda cosas y ofrece métodos para leer y cambiarlas

export class KitchenStore {
	/**
	 * con este private state y con el resetToOrigin estoy creando 2 dependencias ocultas
	 * porque estoy dando valores por defecto que el usuario cuando use el new KitchenStore no
	 * tiene la capacidad de observar o elegir (salen del default-foods.data.ts)
	 *
	 * un store por definición es un contenedor para guardar y darte métodos para leer y cambiarlas
	 * y no par acrearlos desde aquí.
	 * 
	 * para eliminar las dependencias ocultas, en vez de mandar aquí el seed, le digo
	 * que es lo qeu necesita para funcionar pero que se le tiene que pasar cunado se
	 * instancia y no en la pripia instancia
	// private state: KitchenState = {
	// 	food: createDefaultFoods(),
	// };
	 *
	 */

	private state: KitchenState;
	private readonly seed: () => KitchenType[];
	// para no tener dependencias ocultas necesito crear el seed y decirle que en la instacia se le pasa

	constructor(seed: () => KitchenType[]) {
		this.seed = seed;

		// este state inicializa el propio KitchenState con el seed que se le pasa por eso llama al .seed()
		this.state = { food: this.seed() };
	}

	public getAll(): KitchenType[] {
		return this.state.food;
	}

	public findById(id: UUIDType): KitchenType | undefined {
		return this.state.food.find((food) => food.id === id);
	}

	// añado este para comprobar cuando suban una kitchen a través del nombre, que no esté repetida
	public findByName(name: KITCHENS): KitchenType | undefined {
		return this.state.food.find((k) => k.name === name);
	}

	public addKitchen(food: KitchenType): void {
		this.state.food.push(food); // ojo que aquí estamos mutando el arr
	}

	public removeKitchen(id: UUIDType): boolean {
		const inictilFoodLength = this.state.food.length;
		this.state.food = this.state.food.filter((food) => food.id !== id);

		// retorna true si se ha eliminado ya que el length sería menor sino, es que no existia
		return this.state.food.length < inictilFoodLength;
	}

	public resetToOrigin(): void {
		this.state.food = this.seed();
	}
}
