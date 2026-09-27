export interface FoodType {
	id: string;
	name: FOODS;
	color: string;
	borderColor: string;
	votes: number;
}

export type FOODS =
	| "ITALIAN"
	| "SPANISH"
	| "KOREAN"
	| "MEXICAN"
	| "JAPANESE"
	| "CHINESE"
	| "INDIAN"
	| "FRENCH"
	| "ARABIC"
	| "THAILAND";
