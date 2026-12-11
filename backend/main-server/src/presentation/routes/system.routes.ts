import { Router } from "express";
import { SystemController } from "../controllers/system.controller";

export function createSystemRouter(controller: SystemController): Router {
  const router = Router();

  router.get("/health", controller.health);
  router.get("/ice-config", controller.getIceConfig);
  router.get("/rooms/stats", controller.getRoomStats);

  return router;
}
