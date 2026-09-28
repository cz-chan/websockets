import {
	KITCHENS_LIST,
	type KITCHENS,
} from "../../domain/types/kitchen/kitchen.type.ts";

export const isKitchen = (v: unknown): v is KITCHENS =>
	KITCHENS_LIST.includes(v as KITCHENS);
