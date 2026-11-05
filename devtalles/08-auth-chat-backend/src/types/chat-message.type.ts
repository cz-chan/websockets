// esto NO es un reflojo de la db sino cómo se va a manejar el modelo de datos en la app
// en una DB no es buena práctica tener campos en null. para eso creas varias tablas
export interface ChatMessage {
	id: string;
	groupId?: string;
	receiverId?: string;
	sender: Sender;
	content: string;
	createdAt: number; // es más facil manejar números que fechas
}

// en un grupo de chat, SIEMPRE va a haber un groupId por lo que esto es para grupos y el otro para
// chat privados
export interface GroupChatMessage extends ChatMessage {
	groupId: string;
}

export interface Sender {
	id: string;
	name: string;
	email: string;
}
