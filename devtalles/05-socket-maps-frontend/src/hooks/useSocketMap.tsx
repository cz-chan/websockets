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

export const useSocketMap = () => {
	// necesitas una forma de llegar al socket del server (de llegar al contexto)
	const { status, connectToServer, subscribeToMessage, disconnect } =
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

	const [me, setMe] = useState<Client | null>(null);

	// aquí se va a hacer la reconexión con el socket cuando se pierda
	useEffect(() => {
		// si no tenemos las cookies, no llamamos nada porque no existe el usuario
		// esto es vulnerable porque se puede borrar pero...
		const name = Cookies.get("name");
		const color = Cookies.get("color");
		const coordsString = Cookies.get("coords");

		if (!name || !color || !coordsString) return;

		// si el status tb es distinto de algç
		if (status !== "offline") return;

		// si tenemos lo necesario se crea la conexión con el server
		const coords = JSON.parse(coordsString); // <- necesitas verificar si las coords son el obj qu es
		connectToServer(name, color, coords);
	}, [connectToServer, status]);

	useEffect(() => {
		// el map.current y mapContainer.current cosa del useRef que está
		// haciendo referencia a esos componente.
		// este ⬇️ hace referencia al que se ha creado arriba
		if (!mapContainer.current) return;
		if (map.current) return;

		map.current = new mapboxgl.Map({
			// associates the map with your Mapbox account and its permissions
			accessToken: SERVER_CONFIG.mapbox,
			container: mapContainer.current, // container ID
			// starting position [lng, lat]. Note that lat must be set between -90 and 90
			// en maps va al reves: [lat, lng]
			center: [-122.467895, 37.800126],
			zoom: 9, // starting zoom
			attributionControl: false,
		});
	}, []);

	// vamos a querer escuchar los sockets desde este custom hook para poder suscribirnos solo
	// a aquellos mensajes que queramos de manera específica y no a todos por defecto pero
	// tb se podría hacer en el ws context
	const handleResponse = useCallback((response: SocketResponse) => {
		// para mí, una response es lo qeu viene del servidor y una request es lo qeu envia el cliente
		const { payload, type } = response;
		console.log({ payload, type });

		switch (type) {
			case "WELCOME": {
				// console.log("WELCOME MESSAGE");
				setMe(payload);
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
