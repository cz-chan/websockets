import { UUID_REGEX } from "../../config/regex.ts";
import type { UUIDType } from "../../domain/types/uuid/uuid.type";

export const isUUID = (value: unknown): value is UUIDType =>
	typeof value === "string" && UUID_REGEX.test(value);
