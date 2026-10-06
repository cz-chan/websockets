import { WebsocketProvider } from "./context/websocket/WebsocketContet";
import { MapPage } from "./pages/MapPage";

function App() {
	return (
		<WebsocketProvider url="ws://localhost:3200">
			<MapPage />
		</WebsocketProvider>
	);
}

export default App;
