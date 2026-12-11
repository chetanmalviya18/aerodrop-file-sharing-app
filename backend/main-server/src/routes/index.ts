import { Router } from "express";
import fileRoutes from "./file.routes";
import logRoutes from "./log.routes";

const apiRouter = Router();

apiRouter.use("/files", fileRoutes);
apiRouter.use("/logs", logRoutes);

export default apiRouter;
