import type { KitchenType } from "../domain/types/kitchen/kitchen.type.ts";
import { generateUUID } from "../utils/uuid/generate-uuid.ts";

const defaultKitchens: Omit<KitchenType, "id">[] = [
	{
		name: "ITALIAN",
		color: "rgba(0, 146, 70, 0.2)",
		borderColor: "rgb(0, 146, 70)",
		votes: 42,
	},
	{
		name: "SPANISH",
		color: "rgba(241, 191, 0, 0.2)",
		borderColor: "rgb(241, 191, 0)",
		votes: 40,
	},
	{
		name: "KOREAN",
		color: "rgba(0, 52, 120, 0.2)",
		borderColor: "rgb(0, 52, 120)",
		votes: 28,
	},
	{
		name: "MEXICAN",
		color: "rgba(0, 104, 71, 0.2)",
		borderColor: "rgb(0, 104, 71)",
		votes: 23,
	},
	{
		name: "JAPANESE",
		color: "rgba(188, 0, 45, 0.2)",
		borderColor: "rgb(188, 0, 45)",
		votes: 15,
	},
	{
		name: "CHINESE",
		color: "rgba(238, 28, 37, 0.2)",
		borderColor: "rgb(238, 28, 37)",
		votes: 12,
	},
	{
		name: "INDIAN",
		color: "rgba(255, 153, 51, 0.2)",
		borderColor: "rgb(255, 153, 51)",
		votes: 10,
	},
	{
		name: "FRENCH",
		color: "rgba(0, 85, 164, 0.2)",
		borderColor: "rgb(0, 85, 164)",
		votes: 8,
	},
	{
		name: "ARABIC",
		color: "rgba(33, 37, 41, 0.2)",
		borderColor: "rgb(33, 37, 41)",
		votes: 6,
	},
	{
		name: "THAILAND",
		color: "rgba(45, 42, 74, 0.2)",
		borderColor: "rgb(45, 42, 74)",
		votes: 4,
	},
];

export const createDefaultKitchens = (): KitchenType[] => {
	return defaultKitchens.map((kitchen) => ({
		...kitchen,
		id: generateUUID(),
	}));
};
