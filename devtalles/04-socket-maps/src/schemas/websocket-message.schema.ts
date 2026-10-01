import { z } from "zod";

const ACTIONS = {
	get: "GET_CLIENTS",
	register: "CLIENT_REGISTER",
	muve: "CLIENT_MUVED",
};

// validación de los distintos payloads
const latLngSchema = z.object({
	lat: z.number("latitud is required"),
	lng: z.number("logitude is required"),
});

// este discriminatedUnion hace que dependiendo algo (type) se muestre un tipo u otro
export const messageSchema = z.discriminatedUnion("type", [
	z.object({
		type: z.literal(ACTIONS.get),
		payload: z.undefined().optional(),
	}),
	z.object({
		type: z.literal(ACTIONS.muve),
		payload: z.object({
			clientId: z.uuid("ClientId is requierd"),
			name: z.string("name is requierd").min(2),
			color: z.string("color is requierd").min(3).optional(),
			coords: latLngSchema,
		}),
	}),

	z.object({
		type: z.literal(ACTIONS.register),
		payload: z.object({
			clientId: z.uuid("ClientId is requierd"),
			coords: latLngSchema,
		}),
	}),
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
	{ type: typeof ACTIONS.get }
>["payload"];

export type ClientRegisterPayload = Extract<
	MessageParsed,
	{ type: typeof ACTIONS.register }
>["payload"];

export type ClientMuvePayload = Extract<
	MessageParsed,
	{ type: typeof ACTIONS.muve }
>["payload"];
