import http from "http";
import { createApp } from "./app";
import { IceConfigService } from "./application/services/iceConfig.service";
import { RoomService } from "./application/services/room.service";
import { env } from "./infrastructure/config/env";
import { logger } from "./infrastructure/logging/logger";
import { SignalingServer } from "./infrastructure/ws/signaling.server";

const roomRegistry = new RoomService({
  idleTtlMs: env.ROOM_IDLE_TTL_MS,
});

const iceConfigService = new IceConfigService({
  stunUrls: env.STUN_URLS,
  turnUrls: env.TURN_URLS,
  turnSecret: env.TURN_SECRET,
  turnUsername: env.TURN_USERNAME,
  turnPassword: env.TURN_PASSWORD,
  turnTtlSeconds: env.TURN_TTL_SECONDS,
  maxFileSizeBytes: env.MAX_FILE_SIZE_BYTES,
});

const app = createApp({
  roomRegistry,
  iceConfigService,
  frontendUrl: env.FRONTEND_URL,
  adminUrl: env.ADMIN_URL,
});

const server = http.createServer(app);
const signalingServer = new SignalingServer({
  server,
  roomRegistry,
});

server.listen(env.PORT, () => {
  logger.info(
    `[MainApp] Signaling server listening on http://localhost:${env.PORT}`,
  );
});

const shutdown = async (signal: string) => {
  logger.info(`[MainApp] Received ${signal}, shutting down gracefully...`);
  await signalingServer.close();
  server.close(() => {
    process.exit(0);
  });
};

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
