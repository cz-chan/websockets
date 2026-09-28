import { KITCHENS_LIST, type KITCHENS } from "./kitchen.type.ts";

export const isKitchen = (kitchen: unknown): kitchen is KITCHENS =>
	KITCHENS_LIST.includes(kitchen as KITCHENS);
