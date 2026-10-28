import { WebsocketProvider } from "./context/websocket/WebsocketContet";
import { MapPage } from "./pages/MapPage";

function SocketMap() {
	return (
		// esta url es la que le dice al frontend DÓNDE se tiene que conectar
		// sin ella el frontend no sabría a qué conexión de ws debería escuchar
		<WebsocketProvider url="ws://localhost:3200">
			<MapPage />
		</WebsocketProvider>
	);
}

export default SocketMap;
