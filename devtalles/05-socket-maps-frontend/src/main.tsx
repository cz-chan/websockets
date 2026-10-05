import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import SocketMap from "./SocketMap.tsx";

createRoot(document.getElementById("root")!).render(
	<StrictMode>
		<SocketMap />
	</StrictMode>,
);
