import { ConnectForm } from "./context/components/form/ConnectForm";
import { WebsocketProvider } from "./context/websocket/WebsocketContet";
import { MapPage } from "./pages/MapPage";

function App() {
	return (
		<WebsocketProvider url="ws://localhost:3200">
			<ConnectForm onSubmit={() => {}} />
			<MapPage />
		</WebsocketProvider>
	);
}

export default App;
