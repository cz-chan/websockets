//! Este es el objeto que se almacena por cada cliente
export interface WebSocketData {
	clientId: string;
	name: string;
	color: string;
	coords: Latlbg;
}

export interface Latlbg {
	lat: number;
	lng: number;
}

export interface ClientMarker {
	clientId: string;
	name: string;
	color: string;
	coords: Latlbg;
	updatedAt: number;
}

export type IncomingWSMessage =
	| {
			type: "CLIENT_REGISTER";
			payload: {
				name: string;
				color: string;
				coords: Latlbg;
			};
	  }
	| {
			type: "CLIENT_MOVING";
			payload: {
				coords: Latlbg;
			};
	  }
	| {
			type: "GET_CLIENTS";
			payload?: any; // todo: imagina que solo quieres recibir los users que estén cerca
	  };

//! Este es el objeto que recibe el servidor
export interface WebSocketMessage {
	type: MessageType;
	payload: unknown;
}

export type MessageType = "PERSONAL_MESSAGE" | "BROADCAST_MESSAGE";

//! Este es el objeto que se envía al cliente
export interface WebSocketResponse {
	type: ResponseType;
	payload: unknown;
}

export type ResponseType =
	| "ERROR"
	| "PERSONAL_RESPONSE_MESSAGE"
	| "BROADCAST_RESPONSE_MESSAGE"
	| "ITEM_ADDED"
	| "ITEM_UPDATED"
	| "ITEM_DELETED"
	| "ITEMS_LIST";

export type OutGoingWsMessage =
	| {
			type: "ERROR";
			payload: { error: string };
	  }
	| {
			type: "WELCOME";
			payload: { clientId: string };
	  }
	| {
			type: "CLIENTS_STATE";
			payload: ClientMarker[];
	  }
	// ⬆️ para los clientes que llegan, solo a ellos: send()
	// ⬇️ para todos los clientes suscritos al canal: publish()
	| {
			type: "CLIENT_JOINED";
			payload: ClientMarker;
	  }
	| {
			type: "CLIENT_MOVING";
			payload: {
				clientId: string;
				coords: Latlbg;
				updatedAt: number;
			};
	  }
	| {
			type: "CLIENT_LEFT";
			payload: { clientId: string; name: string }; // pongo name para poder devoler el usuario que se fue
	  };
