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

	// creo el popup que aparece para eliminar las vulnerabilidades (XSS) de usar setHTML
	const createPopupContent = (client: Client) => {
		const container = document.createElement("div");

		const title = document.createElement("h3");
		title.textContent = client.name; // texto, nunca HTML

		const lastMove = document.createElement("p");
		lastMove.textContent = `Last move: ${
			client.updatedAt ? new Date(client.updatedAt).toLocaleString() : "-"
		}`;

		const coords = document.createElement("p");
		coords.textContent = `Lat: ${client.coords.lat.toFixed(2)}, Lng: ${client.coords.lng.toFixed(2)}`;

		container.append(title, lastMove, coords);
		return container;
	};

	/*
		función para crear los distintos markers que cada persona va a tener el suto propio
		y los demás podráb ver los de los demás pero solo se puede mover el de uno
	*/
	const createMarker = useCallback(
		(client: Client, draggable: boolean = false) => {
			// si no hay mapa, no hay nada que hacer
			if (!map.current) return;

			// los markers solo se crean por nuevo usuario. si y aexiste no se teine que hacer nada mas
			if (clientMarkers.has(client.clientId)) return;

			const marker = new mapboxgl.Marker({
				color: client.color || "#333",
			})
				.setLngLat([client.coords.lng, client.coords.lat])
				.setPopup(
					new mapboxgl.Popup().setDOMContent(createPopupContent(client)),
				)
				// esta forma crearía la vulnerabilidad XSS
				// .setPopup(
				// 	new mapboxgl.Popup().setHTML(`
				// 	<h3>${client.name}</h3>
				// 	<p><strong>Last move</strong>: ${client.updatedAt?.toLocaleString()}</p>
				// 	<p><strong>Coords</strong>: Lat: ${client.coords.lat.toFixed(2)} , Lng: ${client.coords.lng.toFixed(2)}</p>
				// 	`),
				// )
				.addTo(map.current)
				.setDraggable(draggable)
				// el on puede recibir drag (contantemente al moverse), dragend (última vez), dragstart (al inicio)
				.on("drag", (event) => {
					// este drag es lo que permite a los demás ver cuando algo se mueve por eso necesitas
					// el drag y no un dragend
					send({
						type: "CLIENT_MOVING",
						payload: {
							clientId: client.clientId,
							coords: event.target.getLngLat(),
						},
					});
				})
				.on("dragend", (event) => {
					// coloco aquí dentro las cookies porqeu estas solo las usa el useEffect de reconexión
					// por lo que no le hace falta los XXX puntos intermedios sino el último
					Cookies.set("coords", JSON.stringify(event.target.getLngLat()));

					// modificamos las coordenadas de me para poder mostrarlo en la ui. no hace falta poner
					// me ni setMe como dependencia del callback: no leemos me y setMe es estable entre renders
					// lo hacemos aquí dentro porque es el único punto donde sabemos que NOSOTROS nos hemos
					// movido: el server no nos devuelve nuestro CLIENT_MOVING (ws.publish = a todos menos a mí)
					// y en dragend (no en drag) para hacer un solo re-render al soltar y no uno por frame
					const latLng = marker.getLngLat();
					setMe({
						...client,
						coords: {
							lat: latLng.lat,
							lng: latLng.lng,
						},
						updatedAt: new Date().getTime(),
					});
				});

			// añadimos el marker al map para guardarlo
			clientMarkers.set(client.clientId, marker);

			return marker;
		},
		[send],
	);

	/*
		función para mover y eliminar el marker dependiendo del lng|lat y cliemtId respec
	*/
	const moveMarker = (client: Client) => {
		if (!clientMarkers.has(client.clientId)) return;

		const marker = clientMarkers.get(client.clientId);

		if (!marker) return;

		return marker.setLngLat([client.coords.lng, client.coords.lat]);
	};
	const removeMarker = (clientId: string) => {
		if (!clientMarkers.has(clientId)) return;

		const marker = clientMarkers.get(clientId);
		if (!marker) return;

		clientMarkers.delete(clientId); // borro del map el usuario que se ha ido
		marker.remove(); // elimino el marker
	};

	// para la actualización del lng lat no me haría falta esto proqeu tendría 2 fuentes de verdad
	// desactualizadas entre ellas: este lngLatMarket y el me. por ende, solo uso me
	// const lngLatMarker = (client: Client) => {
	// 	if (!clientMarkers.has(client.clientId)) return;

	// 	const marker = clientMarkers.get(client.clientId);

	// 	if (!marker) return;

	// 	const lngLat = marker.getLngLat();

	// 	return {
	// 		lng: lngLat.lng,
	// 		lat: lngLat.lat,
	// 	};
	// };

	/*
		vamos a querer escuchar los sockets desde este custom hook para poder suscribirnos SOLO
		a aquellos mensajes que queramos de manera específica y no a todos por defecto pero
		tb se podría hacer en el wscontext y des esta manera te suscribirías a todos
	
		imagina que tuvieras un nav y solo cuando este está este activo, salgan en el las notificaciones
		esto es lo que significa suscribirse
	*/
	const handleResponse = (response: SocketResponse) => {
		// para mí, una response es lo qeu viene del servidor y una request es lo qeu envia el cliente
		const { payload, type } = response;
		// console.log({ payload, type });

		switch (type) {
			case "WELCOME": {
				// console.log("WELCOME MESSAGE");
				// este mensaje solo se manda al usuario mismo
				setMe(payload);
				// cuando es welcome se llama al marker para que se cree
				createMarker(payload, true);
				break;
			}

			case "CLIENT_JOINED": {
				// solo necesitamos crear el marcador
				createMarker(payload, false);
				break;
			}

			case "CLIENT_MOVING": {
				moveMarker(payload);
				break;
			}

			case "CLIENT_LEFT": {
				removeMarker(payload.clientId);
				break;
			}

			case "CLIENTS_STATE": {
				payload.forEach((client) => createMarker(client, false));
				break;
			}
		}
	};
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
