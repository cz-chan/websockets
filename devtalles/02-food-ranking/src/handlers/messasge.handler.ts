export const handleMessage = (message: string) => {
	// el message debe validarse que sea el tipo que a JSON.parse "le gusta"
	// sino se romperá. El message es un string que está serializando a un obj
	// pq solo puedo enviar string, por eso hago un stringify en el server y ahora un parse

	try {
		const jsonData = JSON.parse(message);
		console.log("un message", message);
		return jsonData;
	} catch (error) {
		console.error("invalid message", error);
		return null;
	}
};
