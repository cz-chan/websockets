import { SERVER_CONFIG } from "./config/envs.config.ts";
import { WebSocketProvider } from "./context/WSContext.tsx";
import { Home } from "./pages/Home";
import "./styles/index.css";

function KitchensApp() {
	return (
		// añadi el privider del websocket lo más alto posible ya que lo quiero en toda la app
		<WebSocketProvider url={SERVER_CONFIG.wsUrl}>
			<Home />
		</WebSocketProvider>
	);
}

export default KitchensApp;
