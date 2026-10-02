/*
my-service.service tiene dos dependencias ocultas:
 1. crea su store dentro (new MyStore()) en vez de recibirlo
 2. exporta una instancia global (export const myService)
Resultado: piezas acopladas y estado compartido → tests que se contaminan
y no se puede sustituir el store.

Aquí: el store se recibe por constructor y no se exporta instancia.
Todas las instancias se crean en createServer (server.ts).
*/

import type {
	ClientMovePayload,
	ClientRegisterPayload,
} from "../schemas/websocket-message.schema";
import type { ClientsStore } from "../store/clients.store";
import type { ClientMarker } from "../types";

export class ClientsService {
	private readonly clientStore: ClientsStore;

	constructor(clientStore: ClientsStore) {
		this.clientStore = clientStore;
	}

	public getAllClients() {
		return this.clientStore.getAll();
	}

	// el input no es un DTO porque no es la data que viene sino la que esperas, por eso es interfaz
	public registerClient(
		input: ClientRegisterPayload,
	): { error: string } | ClientMarker {
		if (this.clientStore.has(input.clientId)) {
			console.error(input); // aquí iría un logger

			return { error: "Client already exist" };
		}

		const newClient: ClientMarker = {
			...input,
			updatedAt: Date.now(),
			// el updatedAt en el store se está haciendo en updateCoords y no se va a hacer en el service.ts
			// por lo que esto, preferiblemente, para estar todo homogéneo tb debería estar ahí pero a fines
			// de enseñanza y hacer cosas distintas para tener más recursosva a estar aquí
			color: input.color || "#333",
		};

		this.clientStore.add(newClient);
		return newClient;
	}

	public movedClient(
		clientId: string,
		input: ClientMovePayload,
	): { error: string } | ClientMarker {
		const client = this.clientStore.getById(clientId);

		// puede que el cliente se desconecte o pierda conexión
		if (!client) {
			// esta validación es redundante porque hago esto if (!isExisting) return undefined; en el store
			return { error: "Client not register" };
		}

		const updatedClient = this.clientStore.updateCoords(clientId, input.coords);
		if (!updatedClient) {
			return { error: "Could not move client. Client not found" };
		}

		return updatedClient;
	}

	// la idea es la misma que en el store, leer antes de borrar y devolver lo leido
	public leftClient(
		clientId: string,
		// input: ClientLeftPayload, // no hace falta porque no tengo que propagar ni usar ningún payload
		// con el getById cojo al usuario
	): ClientMarker | undefined {
		//! no hacen falta estas dos porque en el método remove del store ya hago la validación de getById
		// const leftUser = this.clientStore.getById(clientId);
		// if (!leftUser) return undefined;

		return this.clientStore.remove(clientId);
	}
}
