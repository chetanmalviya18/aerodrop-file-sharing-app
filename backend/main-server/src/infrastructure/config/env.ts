import "dotenv/config";
import {
  DEFAULT_ROOM_IDLE_TTL_MS,
  DEFAULT_TURN_TTL_SECONDS,
  MAX_FILE_SIZE_BYTES,
} from "../../domain/constants";

const parsePositiveInt = (key: string, defaultValue: number): number => {
  const raw = process.env[key];
  if (!raw) return defaultValue;

  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new Error(
      `Environment variable [${key}] must be a positive integer, got "${raw}".`,
    );
  }
  return parsed;
};

const parseCommaList = (raw: string | undefined, fallback: string[]): string[] => {
  if (!raw || raw.trim() === "") return fallback;
  return raw
    .split(",")
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);
};

export const env = {
  PORT: parsePositiveInt("PORT", 2000),
  NODE_ENV: process.env.NODE_ENV || "development",
  FRONTEND_URL: process.env.FRONTEND_URL || "http://localhost:5173",
  ADMIN_URL: process.env.ADMIN_URL || "http://localhost:5174",
  STUN_URLS: parseCommaList(process.env.STUN_URLS, [
    "stun:stun.l.google.com:19302",
    "stun:stun1.l.google.com:19302",
  ]),
  TURN_URLS: parseCommaList(process.env.TURN_URLS, []),
  TURN_SECRET: process.env.TURN_SECRET || "",
  TURN_USERNAME: process.env.TURN_USERNAME || "",
  TURN_PASSWORD: process.env.TURN_PASSWORD || "",
  TURN_TTL_SECONDS: parsePositiveInt("TURN_TTL_SECONDS", DEFAULT_TURN_TTL_SECONDS),
  ROOM_IDLE_TTL_MS: parsePositiveInt("ROOM_IDLE_TTL_MS", DEFAULT_ROOM_IDLE_TTL_MS),
  MAX_FILE_SIZE_BYTES: parsePositiveInt(
    "MAX_FILE_SIZE_BYTES",
    MAX_FILE_SIZE_BYTES,
  ),
};
