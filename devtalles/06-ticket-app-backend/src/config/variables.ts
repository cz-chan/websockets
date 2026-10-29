import { z } from "zod";

export const variables = z.object({
	DEFAULT_RECENTLY_SERVE_TICKET: z
		.number()
		.describe("How many tickets should be shown on TV?"),
});

export type Variables = z.infer<typeof variables>;

export const configVariables: Variables = {
	DEFAULT_RECENTLY_SERVE_TICKET: 8,
};
