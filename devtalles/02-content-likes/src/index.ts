import { createServer } from "./server";

// console.log("Hello via Bun!");

const server = createServer();

console.log(`server running on p${server.port}`);
