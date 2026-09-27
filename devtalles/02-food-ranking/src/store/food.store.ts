import { createDefaultFoods } from "../data/default-foods.data.ts";
import type { FoodType } from "../types/food/food.type.ts";

interface FoodState {
	food: FoodType[];
}

export class FoodStore {
	private state: FoodState = {
		food: createDefaultFoods(),
	};

	public getAll(): FoodType[] {
		return this.state.food;
	}

	public findById(id: string): FoodType | undefined {
		return this.state.food.find((food) => food.id === id);
	}

	public addFood(food: FoodType): void {
		this.state.food.push(food); // ojo que aquí estamos mutando el arr
	}

	public removeFood(id: string): boolean {
		const inictilFoodLength = this.state.food.length;
		this.state.food = this.state.food.filter((food) => food.id !== id);

		// retorna true si se ha eliminado ya que el length sería menor sino, es que no existia
		return this.state.food.length < inictilFoodLength;
	}

	public resetToOrigin(): void {
		this.state.food = createDefaultFoods();
	}
}
