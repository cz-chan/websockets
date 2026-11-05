import { SERVER_CONFIG } from "../config/server-config";
import { prisma } from "../prisma/db";
import { chatMessageService } from "../services/chat-message.service";
import type { ServerMessage } from "../types";
import { createErrorMessage } from "./error.handlers";

interface SendGroupArgs {
	content: string;
	senderId: string;
	groupId?: string;
}

export const handleSendGroupMessage = async (
	payload: SendGroupArgs,
): Promise<ServerMessage> => {
	try {
		const { content, senderId, groupId } = payload;

		const groupMessage = await chatMessageService.sendGroupMessage(
			content,
			senderId,
			groupId,
		);

		return {
			type: "SEND_GROUP_MESSAGES_RESPONSE",
			payload: {
				groupId: groupMessage.groupId,
				messages: [groupMessage],
			},
		};
	} catch (error) {
		return createErrorMessage(`error to send group message`);
	}
};

export const handleGetGroupMessages = async (
	// lo hago opcional proqeu lo conecto por defecto al defaultChannel pero
	// si se le envía, se conectaría a otro. puede ser útil porqeu dependiendo de otras
	// varibalñes como rol o tipo de link desde el que entre, podría ser un canal u otro
	groupId?: string,
): Promise<ServerMessage> => {
	/*
		el groupId no debería ser el nombre, sino el id porque podrían haber
		grupos conel mimso nombre. y aunqeu estás haciendo el findFirst y nunca
		debería haber uno anterior al que creaste por defecto cuando estabas
		creando la db, podría darse el caso.

		lo más eficiente es crear ese defaultChannel e ir a la db y coger ese
		channelId y guardarlo como .env porque una vez creado, ese id nunca va 
		a cambiar y te evitas hacer consultas innecesarias de búsqueda a la db
		y tan solo usando el id, encuentras el channel.
	*/

	if (!groupId) {
		// esta consulta a prisma debería estar en un .service para no tener prisma desperdigado
		const defaultGroup = await prisma.user.findFirst({
			where: {
				name: SERVER_CONFIG.defaultChannelName,
			},
		});

		if (!defaultGroup) {
			throw new Error("default group not found");
		}

		groupId = defaultGroup.id;
	}

	try {
		const messages = await chatMessageService.getGroupMessages(
			groupId,
			SERVER_CONFIG.takeMessages,
		);

		return {
			type: "SEND_GROUP_MESSAGES_RESPONSE",
			payload: {
				messages: messages,
				groupId: groupId,
			},
		};
	} catch (error) {
		return createErrorMessage(`error getting group messages from ${groupId}`);
	}
};
