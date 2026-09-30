export interface Kitchen {
	id: string; // debería ser uuid pero por ahora lo dejo así para evitar problemas con el id hardcodeado
	name: string;
	votes: number;
	color: string;
	borderColor: string;
}
