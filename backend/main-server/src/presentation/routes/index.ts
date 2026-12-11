import { Router } from "express";
import logRoutes from "./log.routes";

const apiRouter = Router();

apiRouter.use("/logs", logRoutes);

export default apiRouter;
