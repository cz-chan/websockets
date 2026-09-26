import index from "../public/index.html";

const ROOM = "general-chat"; // nombre de la sala general que quiero creaer

type wsData = {
	channelId: string;
	xToken: string;
	session: Session;
};

type Session = {
	id: number;
	sessionId: string;
};

const server = Bun.serve({
	// personalizar el puerto
	port: 3100,

	// rutas
	routes: {
		// "/": new Response("hola mundo!!"), // servir la response
		// servir un archivo en vez de una response
		"/": index,
	},

	fetch(req, server) {
		// obtenemos el param del channelId -> trabajar a través de searchParams tiene problemas de corrupción
		// ya que el envío se puede modificar de manera intencional y cambiando algo manual se rompe.
		// para arreglarlo, se teine que trabajar con cookies (desde el cliente)
		const CHANNEL_ID = new URL(req.url).searchParams.get("channelId") || ""; // ojo al magic string
		// console.log({ CHANNEL_ID });

		// consumo de cookies del cliente -> ojo que no es cookies ⬇️ sino cookie en singular
		const getCookies = new Bun.CookieMap(req.headers.get("cookie") ?? ""); // es como bun consume las cookies
		const xToken = getCookies.get("X-Token"); // nombre de la cookie que yo he puesto (sintácti. igual)

		// const session = JSON.parse(getCookies.get("session")!); // para evitar el " ! "  ⬇️
		const rawSession = getCookies.get("session");
		if (!rawSession) {
			return new Response("no session", { status: 401 });
		}
		let session: Session | null = null;
		try {
			session = JSON.parse(rawSession);
		} catch (err) {
			return new Response("invalid session", { status: 400 });
		}

		console.log({ CHANNEL_ID, session, xToken });

		/* 
			el token o la session pueden venir o no al upgrade por lo que necesitas validaciones
			pero a su vez, estas validaciones pueden hacer que si no viene la sesión, un id o un
			token que directamente no se conecte porque significaría que ese cliente no está 
			autoriza o al menos, no ha pasado por las validaciones que requerimos
		*/
		if (!xToken) return; // hay que validar el jwt cibtra la forma de firma de los propios tokens
		if (!session) return;

		server.upgrade(req, {
			data: {
				channelId: CHANNEL_ID,
				xToken: xToken,
				session: session,
			},
		});
		return undefined;

		// upgrade the request to a WebSocket
		// if (
		// 	server.upgrade(req, {
		// 		data: {
		// 			channelId: CHANNEL_ID,
		// 		},
		// 	})
		// ) {
		// 	return; // do not return a Response
		// }
		// return new Response("Upgrade failed", { status: 500 });
	},
	websocket: {
		data: {} as wsData,

		message(ws, message: string) {
			console.log({ ws, message });

			// .publish() manda a toda la sala el mensaje, .send() solo al cliente que envió el mensaje
			// ws.send(message.toUpperCase()); // el usuario que se conectó

			// el publish necesita estár suscrito prevuamente a una sala (primer argumento)
			// para ello necesitas crear esa suscripción con subscribe("nombre_de_la_sala")
			ws.publish(ROOM, message.toUpperCase()); // ttodos los usuaios conectados
		}, // a message is received
		open(ws) {
			ws.subscribe(ROOM); // suscribo POR DEFECTO al usuario a la sala que quiero
			console.log("client connected");
		}, // a socket is opened
		close(ws, code, message) {
			console.log("client disconnected");
		}, // a socket is closed
		// drain(ws) {}, // the socket is ready to receive more data // handlers
	},
});

console.log(`listening p${server.url.port}`);
