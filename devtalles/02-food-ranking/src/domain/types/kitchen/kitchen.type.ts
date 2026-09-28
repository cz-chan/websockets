import type { UUIDType } from "../uuid/uuid.type.ts";

export interface KitchenType {
	id: UUIDType;
	name: KITCHENS;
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

export type KITCHENS = (typeof KITCHENS_LIST)[number];
