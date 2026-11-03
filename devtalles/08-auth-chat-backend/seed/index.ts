import { password } from "bun";
import { prisma } from "../src/prisma/db";
import { SERVER_CONFIG } from "../src/config/server-config";

//! NUNCA GUARDES EN UNA DB CONTRASEÑAS DE USUARIOS QUE NO ESTÉN HASHEADAS
//! NUNCA
const seedUsers = [
	{
		name: "Juan Perez",
		email: "juan@google.com",
		password: "123456",
	},
	{
		name: "Maria Gomez",
		email: "maria@google.com",
		password: "123456",
	},
	{
		name: "Pedro Rodriguez",
		email: "pedro@google.com",
		password: "123456",
	},
	{
		name: "Ana Lopez",
		email: "ana@google.com",
		password: "123456",
	},
	{
		name: "Luis Martinez",
		email: "luis@google.com",
		password: "123456",
	},
];

const main = async () => {
	console.log("seeding db");

	/*
    para purgar elementos de una db, necesitas borrar elementos desde la tabla
    más baja a la más alta porque si una tabla tiene una dependencia esta
    no permitirá ser borrada. tiene que ser de menos relaciones a más
  */

	await prisma.directMessage.deleteMany(); // esto borra todo. es como un delete * from ... (sin where)
	await prisma.groupMessage.deleteMany();
	await prisma.group.deleteMany();
	await prisma.user.deleteMany();

	/* para hacer la creación se necesita el proceso inverso, de menos dependencias a más */
	// encriptación de contraseña de una sola via
	const usersWithHashedPass = seedUsers.map((user) => ({
		...user,
		password: Bun.password.hashSync(user.password), // bun tiene esta forma de hashear las cosas
	}));

	// crear los usuarios
	await prisma.user.createMany({
		data: usersWithHashedPass,
	});

	// crear el grupo por defecto
	await prisma.group.create({
		data: {
			name: SERVER_CONFIG.defaultChannelName,
		},
	});

	// verificar el nombvre y pass del usuario
	const user = await prisma.user.findUnique({
		where: {
			email: "juan@google.com",
		},
	});

	console.log({ user });
	console.log(
		"Valid pass:",
		// debe dar true si la pass es la misma que la del correo que he elegido
		Bun.password.verifySync("123456", user?.password || ""),
	);

	console.log("finished process");
};
main();
