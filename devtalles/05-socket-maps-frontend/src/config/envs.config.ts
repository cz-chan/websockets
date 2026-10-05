export const SERVER_CONFIG = {
	// es import.meta.env. porque es un proyecto de vite (en el navegador) y no corre con bun (backend) por lo que no existe el process en este
	mapbox: import.meta.env.VITE_MAPBOX_API_KEY,
} as const;
