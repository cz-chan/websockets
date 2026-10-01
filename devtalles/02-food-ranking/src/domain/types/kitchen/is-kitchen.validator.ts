import { KITCHENS_LIST, type KITCHENS } from "./kitchen.type.ts";

// esto sería útil si ya tiviera todas las kitchens del mundo mapeadas y al usuario le diera la
// opción de filtrar y coger 1 de las que tengo y no le permito modificarla pero al estar construido
// de esta manera, necesito que sí puedan modificarlas por loq ue esto es ahora innecesario
export const isKitchen = (kitchen: unknown): kitchen is KITCHENS =>
	KITCHENS_LIST.includes(kitchen as KITCHENS);
