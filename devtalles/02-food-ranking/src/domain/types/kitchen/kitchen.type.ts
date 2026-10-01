import type { UUIDType } from "../uuid/uuid.type.ts";

export interface KitchenType {
	id: UUIDType;
	// name: KITCHENS;
	name: string;
	color: string;
	borderColor: string;
	votes: number;
}

export const KITCHENS_LIST = [
	"ITALIAN",
	"SPANISH",
	"KOREAN",
	"MEXICAN",
	"JAPANESE",
	"CHINESE",
	"INDIAN",
	"FRENCH",
	"ARABIC",
	"THAILAND",
] as const;

// el problema de hacer un type de KITCHENS es que no puedo modificar los nombres de ninguna después de crearlo
export type KITCHENS = (typeof KITCHENS_LIST)[number];
