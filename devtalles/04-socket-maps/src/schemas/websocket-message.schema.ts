import { z } from "zod";

export const CLIENT_ACTIONS = {
	get: "GET_CLIENTS",
	register: "CLIENT_REGISTER",
	move: "CLIENT_MOVING",
	// left: "CLIENT_LEFT",
} as const;
// as const es importante sino TS se quejará de que no es posible proque se puede mutar.

// validación de los distintos payloads
const latLngSchema = z.object({
	lat: z.number("latitud is required"),
	lng: z.number("logitude is required"),
});

// este discriminatedUnion hace que dependiendo algo (type) se muestre un tipo u otro
export const messageSchema = z.discriminatedUnion("type", [
	z.object({
		type: z.literal(CLIENT_ACTIONS.get),
		payload: z.undefined().optional(),
	}),

	z.object({
		type: z.literal(CLIENT_ACTIONS.register),
		payload: z.object({
			clientId: z.uuid("clientId is an UUID and is requierd"), // OJO: es un UUID no un string
			name: z.string("name is requierd").min(2),
			color: z.string("color is requierd").min(3).default("#333"),
			coords: latLngSchema,
		}),
	}),

	z.object({
		type: z.literal(CLIENT_ACTIONS.move),
		payload: z.object({
			clientId: z.uuid("clientId is an UUID and is requierd"),
			coords: latLngSchema,
		}),
	}),

	/* 
	el motivo de quitar esta acción del mensaje que reciben los usuarios es que 
	aun recibiendo este mensaje y borrándose del store, su socket seguiría abierto

	por lo que tendría que quitar el 'CLIENT_LEFT' de todos los sitios y sus types
	
	z.object({
		type: z.literal(CLIENT_ACTIONS.left),
		payload: z.object({
			clientId: z.uuid("clientId is an UUID and is requierd"),
			name: z.string("name is requierd").min(2),
		}),
	}),
	*/
]);

// const typeSchema = z.enum([
// 	"GET_ITEMS",
// 	"ADD_ITEM",
// 	"UPDATE_ITEM",
// 	"DELETE_ITEM",
// ]);

// const payloadSchema = z.object({
// 	id: z.string().optional(),
// 	name: z.string().optional(),
// });

// export const messageSchema = z.object({
// 	type: typeSchema,
// 	payload: payloadSchema.optional(),
// });

export type MessageParsed = z.infer<typeof messageSchema>;

export type GetClientPayload = Extract<
	MessageParsed,
	{ type: typeof CLIENT_ACTIONS.get }
>["payload"];

export type ClientRegisterPayload = Extract<
	MessageParsed,
	{ type: typeof CLIENT_ACTIONS.register }
>["payload"];

export type ClientMovePayload = Extract<
	MessageParsed,
	{ type: typeof CLIENT_ACTIONS.move }
>["payload"];

// export type ClientLeftPayload = Extract<
// 	MessageParsed,
// 	{ type: typeof CLIENT_ACTIONS.left }
// >["payload"];
