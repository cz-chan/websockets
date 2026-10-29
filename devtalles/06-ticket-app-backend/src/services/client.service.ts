import { MyStore } from "../store/client.store";
import { generateUuid } from "../utils/generate-uuid";

export class MyService {
	private readonly myStore: MyStore;

	constructor(myStore: MyStore) {
		this.myStore = myStore;
	}

	getAll() {
		return this.myStore.getAll();
	}

	add(name: string) {
		const newItem: unknown = {
			id: generateUuid(),
			name: name,
		};

		this.myStore.add(newItem);
		return newItem;
	}

	update(id: string, updates: Partial<unknown>): unknown | null {
		const item = this.myStore.findById(id);

		if (!item) {
			return null;
		}

		//! Actualizar el item según las actualizaciones

		return item;
	}

	delete(id: string) {
		return this.myStore.remove(id);
	}
}
