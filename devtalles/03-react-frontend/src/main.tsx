import { StrictMode } from "react";
import ReactDOM from "react-dom/client";
import KitchensApp from "./KitchensApp.tsx";

ReactDOM.createRoot(document.getElementById("root")!).render(
	<StrictMode>
		<KitchensApp />
	</StrictMode>,
);
