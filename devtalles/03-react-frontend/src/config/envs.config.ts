export const SERVER_CONFIG = {
	// es import.meta.env. porque es un proyecto de vite (en el navegador) y no corre con bun (backend) por lo que no existe el process en este
	wsUrl: import.meta.env.VITE_WEBSOCKET_BACKEND_URL,
} as const;
