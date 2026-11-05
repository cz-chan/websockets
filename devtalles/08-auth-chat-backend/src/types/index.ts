import type { ChatMessage, Sender } from "./chat-message.type";

//! esto NO es un reflojo de la db sino cómo se va a manejar el modelo de datos en la app
//! en una DB no es buena práctica tener campos en null. para eso creas varias tablas

//! Este es el objeto que se almacena por cada cliente
export interface WebSocketData {
	clientId: string; // identioficador del dispositivo con el que se conecta. esto es para el ws
	userId: string; // este es el idientificador del usuario
	name: string;
	email: string;
}

// server messages: los mensajes que emite el SERVER

export type ServerMessage =
	| {
			type: "WELCOME"; // tipo de evento
			payload: {
				// lo que devuelve el evento
				userId: string;
				clientId: string;
				name: string;
				email: string;
			};
	  }
	| {
			type: "ERROR";
			payload: {
				error: string;
			};
	  }
	| {
			type: "SEND_GROUP_MESSAGES_RESPONSE";
			payload: {
				groupId: string;
				messages: ChatMessage[];
			};
	  }
	| {
			type: "SEND_DIRECT_MESSAGES_RESPONSE";
			payload: {
				receiverId: string;
				messages: ChatMessage[];
			};
	  }
	| {
			type: "SEND_CONNECTED_USERS_RESPONSE";
			payload: {
				users: Sender[];
			};
	  } // send, solo al que llega
	// si no añadiera estos dos últimos a la lista y solo lo manejara onel
	// SEND_CONNECTED_USERS_RESPONSE cada vez que alguien se va o viene tengo
	// que actualizar la lista con todos los usuarios y enviarla
	// cosa que con 1000 usuario, serían 1000000 de envíos. de esta forma es 1-1
	| {
			type: "USER_CONNECTED";
			payload: {
				user: Sender;
			};
	  } // ws.publish
	| {
			type: "USER_DISCONNECTED";
			payload: { userId: string };
	  }; // server.publish

// client messages: los mensajes que emite el CLIENTE
export type ClientMessage =
	| {
			type: "SEND_GROUP_MESSAGE";
			payload: {
				content: string;
				groupId: string;
			};
	  }
	| {
			type: "SEND_DIRECT_MESSAGE";
			payload: {
				content: string;
				receiverId: string;
			};
	  }
	| {
			type: "GET_GROUP_MESSAGES";
			payload: {
				groupId: string;
			};
	  }
	| {
			type: "GET_DIRECT_MESSAGES";
			payload: {
				receiverId: string;
			};
	  };

export interface HandleResult {
	personal: ServerMessage[];
	broadcast: ServerMessage[];
}
