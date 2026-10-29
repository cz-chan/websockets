import "./map-page.css";

import { ConnectForm } from "../context/components/form/ConnectForm.tsx";
import { useSocketMap } from "../hooks/useSocketMap.tsx";

export const MapPage = () => {
	/*
	el mapa de mapbox NO es de react: new mapboxgl.Map() crea un objeto pesado
	(canvas WebGL, tiles, listeners) que mapbox gestiona por su cuenta sobre el DOM.

	problema: en react, cada vez que cambia un useState, el componente (y sus hijos)
	se vuelve a ejecutar entero (re-render). si creáramos el mapa en el cuerpo del
	componente, se crearía un mapa NUEVO en cada render (parpadeo, recarga de tiles,
	fugas de memoria).

	solución (dentro del hook):
	- useRef: guarda el mapa en una "caja" que sobrevive entre renders, y cambiar
		.current NO provoca re-render
	- useEffect(..., []): crea el mapa una sola vez, tras el primer render
		(cuando el <div> ya existe en el DOM)
	- if (map.current) return: evita crearlo dos veces (StrictMode ejecuta los
		efectos dos veces en desarrollo)

	el custom hook NO evita renders: se ejecuta dentro de MapPage como si su código
	estuviera escrito aquí. lo que hace es encapsular la lógica del mapa
	(separar responsabilidades): MapPage solo pinta el <div> y el hook se encarga
	del mapa.

	idea para los sockets: cuando llegue un evento, tocar el mapa directamente vía
	ref (ej. marker.setLngLat) en vez de hacer setState, así react no re-renderiza.
	*/
	const { mapContainer, map, connectToServer, me, disconnect, status } =
		useSocketMap();

	const handleSubmit = (name: string, color: string) => {
		// esto viene de mapbpx y da las coorde. centrales del mapa
		const currentCenter = map.current?.getCenter();

		if (!currentCenter) return;

		connectToServer(name, color, {
			lat: currentCenter.lat,
			lng: currentCenter.lng,
		});
	};

	return (
		<>
			{me ? (
				<section className="user-info">
					{status !== "connected" && (
						<span className="status-connecting">connecting...</span>
					)}
					<span>you: {me.name}</span>
					<span>
						Color: <span style={{ color: me.color }}>{me.color}</span>
					</span>
					<p>
						Current location: {me.coords.lng.toFixed(2)},{" "}
						{me.coords.lat.toFixed(2)}{" "}
					</p>
					<p>
						Last update:{" "}
						{me.updatedAt ? new Date(me.updatedAt).toLocaleString() : ""}
					</p>
					<button
						onClick={disconnect}
						className="disconnect-btn"
					>
						disconnect
					</button>
				</section>
			) : (
				<ConnectForm onSubmit={handleSubmit} />
			)}

			<div
				className="map-container"
				ref={mapContainer} // asociamos la referencia al mapContainer
			></div>
		</>
	);
};
