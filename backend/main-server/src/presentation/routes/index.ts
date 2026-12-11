import { Router } from "express";
import { SystemController } from "../controllers/system.controller";
import logRoutes from "./log.routes";
import { createSystemRouter } from "./system.routes";

export function createApiRouter(systemController: SystemController): Router {
  const apiRouter = Router();

  apiRouter.use("/", createSystemRouter(systemController));
  apiRouter.use("/logs", logRoutes);

  return apiRouter;
}
