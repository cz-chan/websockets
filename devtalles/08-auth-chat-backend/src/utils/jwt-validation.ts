/*
  ten en cuenta que un jwt tiene 3 elementos:
    1. header: dice qué tipo de encriptación usa
    2. el body: donde está la información a encriptar -> esta se puede ver fácilmente por culaquiera
    3. clave secreta: esto es lo que dice si el JWT es válido. es donde está la 
    clave secreata que se compara y puede decir si es o no válido si coincide o no

    ojo: la info que guardas tú está en el body (2) por lo que cualquiera puede ver esa
    info por lo que es importante guardar ahí información que si se filtra o alguien la ve
    no pueda hacer nada con ella. por jemplo un "uuid", "nombre", "avatar", "link al perfil"
    pero nunca contraseñas, correos o datos sensibles

    https://www.jwt.io/
*/
import * as jose from "jose";
import { SERVER_CONFIG } from "../config/server-config";

interface JWTPayload {
	userId: string;
}

export const generateJWT = async (userId: string): Promise<string> => {
	// creas el secret
	const secret = new TextEncoder().encode(SERVER_CONFIG.jwtSecret);

	// creas el token pasándole como body aquello que quieres qeu lleve. en este caso, userId
	// la duracuón que tiene el token (necesitas que expire relativamente frecuente)
	// le dices el algoritmo que quieres que use
	const token = await new jose.SignJWT({ userId })
		.setProtectedHeader({
			alg: "HS256",
		})
		.setExpirationTime("2h")
		.sign(secret);

	return token;

	/*
    esta función podría tener un trycatch pero como lo que devuelve es un string
    si devuelves un return con un string en el catch la función que la llame
    entenderá que ha sido exitoso la creación del token.

    conviene capturar el error más arriba, donde alguna función pueda hacer
    algo con ese error y avisar al usuario de qué es lo que ha psado
    en este caso, tiene sentido capturarlo en el handleLogin
  */
};

export const verifyJWT = async (token: string): Promise<JWTPayload | null> => {
	const secret = new TextEncoder().encode(SERVER_CONFIG.jwtSecret);

	try {
		const { payload } = await jose.jwtVerify<JWTPayload>(token, secret, {
			algorithms: ["HS256"],
		});

		return payload;
	} catch (error) {
		if (error instanceof jose.errors.JOSEError) return null; // token no válido
		throw error; // fallo del servidor
	}
};
