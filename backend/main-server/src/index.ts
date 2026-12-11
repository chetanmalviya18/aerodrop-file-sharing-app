import { app } from "./app";
import { env } from "./config/env";
import { logger } from "./utils/logger";

// Start HTTP Server
app.listen(env.PORT, () => {
  logger.info(`[MainApp] Server is running on http://localhost:${env.PORT}`);
});
