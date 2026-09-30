import { WebSocketProvider } from "./context/WSContext.tsx";
import { Home } from "./pages/Home";
import "./styles/index.css";

function KitchensApp() {
	return (
		// añadi el privider del websocket lo más alto posible ya que lo quiero en toda la app
		<WebSocketProvider url="ws://localhost:3200">
			<Home />
		</WebSocketProvider>
	);
}

export default KitchensApp;
