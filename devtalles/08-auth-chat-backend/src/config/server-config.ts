const jwtSecret = process.env.JWT_SECRET;

if (!jwtSecret) {
	throw new Error("JWT_SECRET .env is missing");
}

export const SERVER_CONFIG = {
	port: Number(process.env.PORT) || 3000,
	defaultChannelName: process.env.DEFAULT_CHANNEL || "default-channel",
	jwtSecret,
	takeMessages: 30,
} as const;
