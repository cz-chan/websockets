import "mapbox-gl/dist/mapbox-gl.css";
import * as mapboxgl from "mapbox-gl/esm";

import Cookies from "js-cookie";

import { use, useCallback, useEffect, useRef, useState } from "react";
import { SERVER_CONFIG } from "../config/envs.config";

import {
	WebsocketContext,
	type SocketResponse,
} from "../context/websocket/WebsocketContet";
import type { Client } from "../types";

/*
	necesitamos una estructura de datos que permita guardar la información del usuario
	para crear los distintos marcadores (solo podrá mover el marcador el usuario que 
	sea dueño de ese marcado y solo en las instancias de cada uno de los usuarios se 
	podrá mover ese marcador)

	la info que nos hace falta es:
		- clientId: uuid -> apunta a un Marker (viene de mapbox)
*/
const clientMarkers = new Map<string, mapboxgl.Marker>();

export const useSocketMap = () => {
	// necesitas una forma de llegar al socket del server (de llegar al contexto)
	const { status, connectToServer, subscribeToMessage, disconnect, send } =
		use(WebsocketContext);

	/*
	usamos useRef y no useState porque queremos devolver la misma "caja"
	sin que se actualice cada render. es útil para datos que no se "pintan" en UI
	
	por eso tanto el mapContainer como el map, no pueden ser useStates ni estar 
	"creados en duro" en el componente. Deben estar siempre en useRefs y aquello que 
	quieras cambiar lo haces a través de un useEffect
	*/
	const mapContainer = useRef<HTMLDivElement>(null);

	const map = useRef<mapboxgl.Map>(null);

	// este me será util para saber si estoy o no conectado (yo) y mostrar una pantalla de
	// "login" o el componente con tus datos
	const [me, setMe] = useState<Client | null>(null);

	// aquí se va a hacer la reconexión con el socket cuando se pierda
	useEffect(() => {
		// si no tenemos las cookies, no llamamos nada porque no existe el usuario
		// esto es vulnerable porque se puede borrar pero...
		const name = Cookies.get("name");
		const color = Cookies.get("color");
		const coordsString = Cookies.get("coords");

		// si no hay cookies (es lo mínimo necesario) no se entra en el modo reconexión
		if (!name || !color || !coordsString) return;

		// si el status tb es distinto de off
		if (status !== "offline") return;

		// si tenemos lo necesario se crea la conexión con el server
		const coords = JSON.parse(coordsString); // <- necesitas verificar si las coords son el obj que es
		// porque al venir del navegador se podría haber corrompido
		connectToServer(name, color, coords);
	}, [connectToServer, status]);

	useEffect(() => {
		// necesitamos hacer las siguientes validaciones para que no hayan rerenders de componentes
		// ya que el useRef permite guardar las referencias entre estos rerender por lo que si ya
		// existen (o aún no se ha creado el mapcontainer) que no ejecute el efecto ya que no
		// es necesario (ya existe, o aún no existe). en caso de mapContainer != false y map = false
		// se ejecuta. porque dice que hay algo pero aún no se ha generado ese mapbox y este effect
		// es el que da las cordenadas
		if (!mapContainer.current) return;
		if (map.current) return;

		map.current = new mapboxgl.Map({
			// associates the map with your Mapbox account and its permissions
			accessToken: SERVER_CONFIG.mapbox,
			container: mapContainer.current, // container ID
			// starting position [lng, lat]. Note that lat must be set between -90 and 90
			// en maps va al reves: [lat, lng]
			center: [-122.467895, 37.800126],
			zoom: 14, // starting zoom
			attributionControl: false,
		});

		// no hay dependencias proqeu se teine que renderizar cada vez que se cree un mapa
	}, []);

	/*
		función para crear los distintos markers que cada persona va a tener el suto propio
		y los demás podráb ver los de los demás pero solo se puede mover el de uno
	*/
	const createMarker = (client: Client, draggable: boolean = false) => {
		// si no hay mapa, no hay nada que hacer
		if (!map.current) return;

		// los markers solo se crean por nuevo usuario. si y aexiste no se teine que hacer nada mas
		if (clientMarkers.has(client.clientId)) return;

		const marker = new mapboxgl.Marker({
			color: client.color || "#333",
		})
			.setLngLat([client.coords.lng, client.coords.lat])
			.setPopup(new mapboxgl.Popup().setHTML(`<span>${client.name}</span>`))
			.addTo(map.current)
			.setDraggable(draggable)
			// el on puede recibir drag (contantemente al moverse), dragend (última vez), dragstart (al inicio)
			.on("drag", (event) => {
				Cookies.set("coords", JSON.stringify(event.target.getLngLat()));
				send({
					type: "CLIENT_MOVING",
					payload: {
						clientId: client.clientId,
						coords: event.target.getLngLat(),
					},
				});
			});

		// añadimos el marker al map para guardarlo
		clientMarkers.set(client.clientId, marker);

		return marker;
	};

	/*
		vamos a querer escuchar los sockets desde este custom hook para poder suscribirnos SOLO
		a aquellos mensajes que queramos de manera específica y no a todos por defecto pero
		tb se podría hacer en el wscontext y des esta manera te suscribirías a todos
	
		imagina que tuvieras un nav y solo cuando este está este activo, salgan en el las notificaciones
		esto es lo que significa suscribirse
	*/
	const handleResponse = useCallback((response: SocketResponse) => {
		// para mí, una response es lo qeu viene del servidor y una request es lo qeu envia el cliente
		const { payload, type } = response;
		console.log({ payload, type });

		switch (type) {
			case "WELCOME": {
				// console.log("WELCOME MESSAGE");
				// este mensaje solo se manda al usuario mismo
				setMe(payload);
				// cuando es welcome se llama al marker para que se cree
				createMarker(payload, true);
				break;
			}
		}
	}, []);

	// si se desconecta manual, ponermos el setMe como null porque ya no existe
	useEffect(() => {
		if (status === "offline") setMe(null);
	}, [status]);

	useEffect(() => {
		return subscribeToMessage(handleResponse);
	}, [subscribeToMessage]);

	return {
		me,
		map,
		status,
		disconnect,
		mapContainer,
		connectToServer,
	};
};
