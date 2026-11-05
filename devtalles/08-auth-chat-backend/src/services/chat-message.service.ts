import { SERVER_CONFIG } from "../config/server-config";
import { prisma } from "../prisma/db";
import type { ChatMessage, GroupChatMessage } from "../types/chat-message.type";

class ChatMessageService {
	// mensajes grupales
	async sendGroupMessage(
		content: string,
		senderId: string,
		groupId?: string,
	): Promise<GroupChatMessage> {
		// usar por defecto el groupId que está en las .env
		// no pongo if(!group){...} porque un string vacio ("") sería válido y no lo quiero
		if (groupId === undefined) {
			// el servicio depende directamente de Prisma. Si cambias de ORM,
			// tocas todos los servicios, y para hacer tests tienes que mockear prisma
			// por lo que estás creando una posible deuda técnica. deberías usar un
			// partón repository
			// Trade-off: el servicio queda acoplado a Prisma. Alternativa: patrón Repository
			// (interfaz + implementación con Prisma), útil para testear o cambiar de ORM.
			const defaultGroup = await prisma.group.findFirst({
				/*
          ojo, esta forma de obtener el dafault group podría estar bien en la 
          mayoría de casos y ser válida pero el problema de obtenerlo por el nombre
          es que puede haber otro grupo distonto, que no has creado tú, que sea privado
          y que tenga el mismo nombre y que esté en primera posición
          
          por lo qeu lo mejor sería en vez de coger por el nombre, sería usar el id cuando
          has creado ese grupo por defecto ya que al ser "por defecto" lo has creado antes
          de lanzar a producción la app y sabes cuál es ese id or lo que podrías crear una
          variable .env y sar el SERVER_CONFIG.defaultChannelId como obtención de la clave
          en vez de el nombre
        */
				where: {
					// id: SERVER_CONFIG.defaultChannelId, // esto sería lo indicado
					name: SERVER_CONFIG.defaultChannelName,
				},
			});
			// esta validación siempre la haces aunque sabes a ciencia cierta que ese
			// defaultGroup por el id siempre está porque lo has creado desde el inicio
			if (!defaultGroup) {
				throw new Error("Default group not found");
			}

			groupId = defaultGroup.id;
		}

		// obtenemos el sender del mensaje para poder devolver del sender el emaily el name
		const sender = await prisma.user.findFirst({
			where: {
				id: senderId,
			},
		});
		if (!sender) {
			throw new Error("sender not found");
		}

		const groupMessage = await prisma.groupMessage.create({
			data: {
				content,
				groupId,
				senderId,
			},
		});

		return {
			id: groupMessage.id,
			content: content,
			createdAt: groupMessage.createdAt.getTime(), // al ser dta != number, coges el timestamp
			groupId: groupId,
			sender: {
				id: senderId,
				name: sender.name,
				email: sender.email,
			},
		};
	}

	async getGroupMessages(
		groupId: string,
		// añadiendo aquí un offset y un take podríamos hacer una paginación inversa.
		// es lo que hace whastapp cuando haces scroll hacia arriba y carga los mensajes anteriores
		take: number,
		// offset: number,
	): Promise<ChatMessage[]> {
		const messages = await prisma.groupMessage.findMany({
			// solo con el findMany y where trae TODOS los mensjaes del grupo y quieres limitar eso
			where: {
				groupId: groupId,
			},
			// este includes sería como hacer un INNER JOIN dentro de una db, incluir el sender del message
			// es necesario para obtener los id, email y name del sender para el retorno de este objeto
			include: {
				sender: true,
				// group: true // si necesitaras el groupId sería así
			},
			// devuelve los últimos (desc, asc devolvería los primeros) 30 mensajes
			orderBy: {
				createdAt: "desc",
			},
			take: take,
		});

		return messages.map((message) => ({
			id: message.id,
			groupId: groupId,
			content: message.content,
			createdAt: message.createdAt.getTime(),
			sender: {
				// aquí es donde entra la clave del INNER JOIN
				id: message.sender.id,
				name: message.sender.name,
				email: message.sender.email,
			},
		}));
	}

	// mensajes directos
}

// creo la única instancia que va a haber de chatMessaheService (podría hacerse desde el server
// para centralizarlo todo)
export const chatMessageService = new ChatMessageService();
