import { z } from "zod";

// ESTOS ESQUEMAS DE ZOD VALIDAN LO QUE VA DEL CLIENTE AL SERVIDOR, NO AL REVÉS
// EL SERVER SÉ LO QUE MANDA PORQUE LO HE CREADO YO Y ES ALGO FIJO Y ESTABLE
// MIENTRAS QUE LO QUE MANDA EL CLIENTE PUEDE SER CUALQUIER COSA POR LO QEU ME
// ES NECESARIO VALIDAR PARA QUE CUMPLA EL ESQUEMA QUE EL SERVER ESPERA

export const messageSchema = z.discriminatedUnion("type", [
	//! ojo, deben ser IGUALES a lo que el server espera por parte del cliente: ClientMessage
	z.object({
		type: z.literal("SEND_GROUP_MESSAGE"),
		payload: z.object({
			content: z.string("content is required"),
			groupId: z.string().optional(), // si no viene, usas el default chat id
		}),
	}),
	z.object({
		type: z.literal("SEND_DIRECT_MESSAGE"),
		payload: z.object({
			content: z.string("content is required"),
			receiverId: z.string("receiverId is required"),
		}),
	}),
	z.object({
		type: z.literal("GET_GROUP_MESSAGES"),
		payload: z.object({
			groupId: z.string("groupId is required"),
		}),
	}),
	z.object({
		type: z.literal("GET_DIRECT_MESSAGES"),
		payload: z.object({
			receiverId: z.string("receiverId is required"),
		}),
	}),
]);
