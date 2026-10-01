import { z } from "zod";
import { MESSAGE_TYPES } from "../types/websockets/ws-message.type.ts";
// import { KITCHENS_LIST } from "../types/kitchen/kitchen.type.ts";
import type { UUIDType } from "../types/uuid/uuid.type.ts";

// definición del objeto payload que envia el cliente
/*
  {
    type: 'GET_KITCHENS',
    payload: {
      id: string;
      name: KITCHENS;
      votes: number;

    }
  }
*/

const typeSchema = z.enum(MESSAGE_TYPES);

// const kitchenTypes = z.enum(KITCHENS_LIST);

const uuidSchema = z.uuid().transform((v) => v as UUIDType);

const payloadSchema = z.object({
	id: uuidSchema.optional(),
	// name: kitchenTypes.optional(),
	name: z.string().optional(),
	color: z.string().optional(),
	borderColor: z.string().optional(),
	votes: z.number().optional(),
});

export const messageSchema = z.object({
	type: typeSchema,
	payload: payloadSchema.optional(),
});

// para validar los tipos del payload de los hanlders
export type MessageParsed = z.infer<typeof messageSchema>;

// este no lo usamos porque puede venir null pero el messageSchema siempre viene
// export type MessagePayload = z.infer<typeof payloadSchema>;
