import express from "express";
import cors from "cors";
import { httpLogger } from "./middleware/logger.middleware";
import { globalErrorHandler } from "./middleware/error.middleware";
import apiRouter from "./routes";

const app = express();

app.use(cors());
app.use(express.json());
app.use(httpLogger);

// Setup aggregated API routes
app.use("/api", apiRouter);

// Global Error Handler
app.use(globalErrorHandler);

export { app };
