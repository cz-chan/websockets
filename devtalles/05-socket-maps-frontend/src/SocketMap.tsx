import { ConnectForm } from "./context/components/form/ConnectForm";
import { MapPage } from "./pages/MapPage";

function App() {
	return (
		<>
			<ConnectForm onSubmit={() => {}} />
			<MapPage />
		</>
	);
}

export default App;
