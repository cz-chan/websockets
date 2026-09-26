import index from "../public/index.html";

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
		message(ws, message) {
			console.log({ ws, message });
		}, // a message is received
		open(ws) {
			console.log("client connected");
		}, // a socket is opened
		close(ws, code, message) {
			console.log("client disconnected");
		}, // a socket is closed
		// drain(ws) {}, // the socket is ready to receive more data // handlers
	},
});

console.log(`listening p${server.url.port}`);
