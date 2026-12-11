import express, { Express } from "express";
import cors from "cors";
import { IRoomRegistry } from "./application/ports/room-registry.port";
import { IceConfigService } from "./application/services/iceConfig.service";
import { SystemController } from "./presentation/controllers/system.controller";
import { globalErrorHandler } from "./presentation/middleware/error.middleware";
import { httpLogger } from "./presentation/middleware/logger.middleware";
import { createApiRouter } from "./presentation/routes";

export interface AppDependencies {
  roomRegistry: IRoomRegistry;
  iceConfigService: IceConfigService;
  frontendUrl: string;
  adminUrl?: string;
}

export function createApp(deps: AppDependencies): Express {
  const app = express();

  const allowedOrigins = Array.from(
    new Set(
      [deps.frontendUrl, deps.adminUrl ?? ""]
        .flatMap((raw) => raw.split(","))
        .map((origin) => origin.trim())
        .filter(Boolean),
    ),
  );

  app.use(
    cors({
      origin:
        allowedOrigins.length === 0
          ? "*"
          : allowedOrigins.length === 1
            ? allowedOrigins[0]
            : allowedOrigins,
    }),
  );
  app.use(express.json());
  app.use(httpLogger);

  const systemController = new SystemController(
    deps.roomRegistry,
    deps.iceConfigService,
  );
  app.use("/api", createApiRouter(systemController));

  app.use(globalErrorHandler);

  return app;
}
