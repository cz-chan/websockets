import { UUID_REGEX } from "../../../config/regex.ts";
import type { UUIDType } from "./uuid.type.ts";

export const isUUID = (value: unknown): value is UUIDType =>
	typeof value === "string" && UUID_REGEX.test(value);
