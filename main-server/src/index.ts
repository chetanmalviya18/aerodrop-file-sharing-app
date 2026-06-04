import path from "path";
import { fork } from "child_process";
import { app } from "./app";
import { env } from "./config/env";
import { logger } from "./utils/logger";

// --- Worker Initialization Function ---
function startWorkers() {
  const isTsNode = __filename.endsWith(".ts");
  const workerFile = isTsNode ? "cleanup.worker.ts" : "cleanup.worker.js";
  const workerPath = path.join(__dirname, "workers", workerFile);

  logger.info(`[MainApp] Locating worker file at: ${workerPath}`);

  const worker = fork(workerPath, [], {
    execArgv: process.execArgv,
  });

  worker.on("online", () => {
    logger.info("[MainApp] Cleanup worker is online.");
  });

  worker.on("exit", (code) => {
    logger.warn(`[MainApp] Cleanup worker exited with code ${code}.`);
  });

  worker.on("error", (error) => {
    logger.error(error, "[MainApp] Cleanup worker encountered an error");
  });
}

// Start HTTP Server
app.listen(env.PORT, () => {
  logger.info(`[MainApp] Server is running on http://localhost:${env.PORT}`);
  startWorkers();
});
