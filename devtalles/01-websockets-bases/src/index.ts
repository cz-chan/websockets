import index from "../public/index.html";

const ROOM = "general-chat"; // nombre de la sala general que quiero creaer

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
		// upgrade the request to a WebSocket
		if (server.upgrade(req)) {
			return; // do not return a Response
		}
		return new Response("Upgrade failed", { status: 500 });
	},
	websocket: {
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
