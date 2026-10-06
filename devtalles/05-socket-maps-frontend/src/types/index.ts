// mismas interfaces que hay en el server (04-socket-maps)
export interface LatLng {
	lat: number;
	lng: number;
}

// este cliente es el mismo que tiene el back (allí es WebSocketData)
export interface Client {
	clientId: string;
	name: string;
	color: string;
	coords: LatLng;
	updatedAt?: number;
}
