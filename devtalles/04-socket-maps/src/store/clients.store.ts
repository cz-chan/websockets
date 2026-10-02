/**
 * El store es el lugar donde vas a manejar los datos
 *
 * vamos a trabajar con Maps (key-value) porque cunaod se tienen una ingente
 * cantidad de websockets entrando-saliendo es más sencillo y eficiente trabajar con
 * mapas en vez de arrays
 */

import type { ClientMarker, Latlbg } from "../types";

interface ClientsStoreState {
	client: Map<string, ClientMarker>;
}

export class ClientsStore {
	// hay que llevar cuidado con no tener dependencias ocultas y no inicializar aquí un store propio
	private state: ClientsStoreState = {
		client: new Map<string, ClientMarker>(),
	};

	getAll(): ClientMarker[] {
		return Array.from(this.state.client.values());
	}

	getById(clientId: string): ClientMarker | undefined {
		return this.state.client.get(clientId);
	}

	has(clientId: string): boolean {
		return this.state.client.has(clientId);
	}

	add(client: ClientMarker): ClientMarker {
		this.state.client.set(client.clientId, client);
		return client;
	}

	updateCoords(
		clientId: string,
		coords: Latlbg,
	): ClientMarker | { error: string } {
		const isExisting = this.getById(clientId);
		if (!isExisting) return { error: "client do not exist" };

		const updateClient: ClientMarker = {
			...isExisting,
			coords,
			updatedAt: Date.now(),
		};

		// esto estaría de más porque JS pasa por referencia pero para dejarlo mejor indicado
		this.state.client.set(clientId, updateClient);
		return updateClient;
	}

	/*
	yo no solo quiero tener borrar sino además decir quién se ha ido por lo que necesito devolver 
	un clientMarker o undefined (si no se va o hay error)
	remove(clientId: string): boolean {
		return this.state.client.delete(clientId);
	}
	*/

	// la idea aqui es: leer antes de borrar y devolver lo que había.
	remove(clientId: string): ClientMarker | undefined {
		const leftClient = this.state.client.get(clientId); // obtengo al cliente
		if (!leftClient) return undefined; // si no hay, no sabe qué estás pidiendo

		this.state.client.delete(clientId); // borro el cliente
		return leftClient; // devuelvo el cliente
	}
}
