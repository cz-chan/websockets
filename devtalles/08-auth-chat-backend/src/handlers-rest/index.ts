import z from "zod";
import { prisma } from "../prisma/db";
import { generateJWT } from "../utils/jwt-validation";

interface AuthResponse {
	token: string;
	user: {
		id: string;
		name: string;
		email: string;
	};
}

const bodySchema = z.object({
	email: z.string(),
	password: z.string(),
});

// type BodySchema = z.infer<typeof bodySchema>;

// en esta función se podría usar Hono.dev o express para hacer el RESTFull API
export const handleApiRequest = async (req: Request) => {
	const url = new URL(req.url); // para coger el pathname o parameter de forma más sencilla

	// esto es lo que sería un login (login = POST + path concreto)
	if (req.method === "POST" && url.pathname === "/api/login") {
		return handleLogin(req);
	}
};

const handleLogin = async (req: Request): Promise<Response> => {
	// al estar usando promesas siempre debería ir entre un trycatch
	// de esta manera si el body no es un json válido también cogería el
	// error y no solo cuando la data no el del tipo que quiero
	try {
		const body = await req.json();

		// safeParse devuelve { data, success, error }
		const result = bodySchema.safeParse(body);

		if (!result.success) {
			// si no hagop este .map devolvería algo como Object object
			const errorMessages = result.error.issues.map((issue) => issue.message);
			return Response.json(
				{ error: `validation error: ${errorMessages.join(", ")}` },
				{ status: 400 }, // 400 es más apropiado para datos inválidos
			);
		}

		const { email, password } = result.data;

		const user = await prisma.user.findUnique({
			where: { email: email },
		});

		if (!user) {
			return new Response(JSON.stringify({ error: "invalid credentials" }), {
				status: 404,
				headers: {
					"Content-Type": "application/json",
				},
			});
		}

		// como el pass debe ser siempre string, lo paso como un ``
		const isPassMatch = Bun.password.verifySync(`${password}`, user.password);

		if (!isPassMatch) {
			return new Response(JSON.stringify({ error: "invalid credentials" }), {
				status: 401,
				headers: {
					"Content-Type": "application/json",
				},
			});
		}

		const token = await generateJWT(user.id);

		// valido el body que le voy a enviar
		const bodyResponse: AuthResponse = {
			token,
			user: {
				id: user.id,
				name: user.name,
				email: user.email,
			},
		};

		// en el caso de que haya user y haga match con la pass, devuelve el user
		return new Response(JSON.stringify(bodyResponse), {
			status: 200,
			headers: {
				"Content-Type": "application/json",
			},
		});
	} catch (err) {
		// Manejo de error si req.json() falla (body no es JSON válido)
		return Response.json({ error: "invalid JSON body" }, { status: 400 });
	}
};
