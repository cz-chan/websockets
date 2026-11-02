import { use } from "react";
import { WebsocketContext } from "../components/context/WebSocketContext";

/**
 * este hoock permite delegar la función de escucha a componentes de react
 * para escuchar SOLO aquellos que le interesan a esa parte del cliente
 *
 * en este hook va a estar centralizado todo lo que es necesario en la app:
 * crear, ver colas, despachar...
 *
 * este hook lo puedes ver como una traducción de ws (backend) a react (frontend)
 * para no tener las cosas desperdigadas
 */
export const useSocketTicket = () => {
	const { send, subscribeToMessage } = use(WebsocketContext);

	const createTicket = (isPreferential: boolean) => {
		send({
			type: "CREATE_TICKET",
			payload: { isPreferential: isPreferential },
		});
	};

	const getQueueState = () => {
		// el payload se podría o no hacer que se envie pero por comodidad y coherencia con los
		// demás lo envio vacio
		send({ type: "GET_STATE", payload: {} });
	};

	const requestNextTicket = (
		deskNumber: number,
		forceNormalTicket: boolean,
	) => {
		send({
			type: "REQUEST_NEXT_TICKET",
			payload: {
				deskNumber: deskNumber,
				forceNormalTicket: forceNormalTicket,
			},
		});
	};

	return {
		// props
		// methods
		createTicket,
		getQueueState,
		requestNextTicket,

		// subscriptions
		subscribeToMessage, // delegas la funcion, aquí no hace nada
	};
};
