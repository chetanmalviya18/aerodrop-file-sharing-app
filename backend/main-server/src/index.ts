import { app } from "./app";
import { env } from "./infrastructure/config/env";
import { logger } from "./infrastructure/logging/logger";

// Start HTTP Server
app.listen(env.PORT, () => {
  logger.info(`[MainApp] Server is running on http://localhost:${env.PORT}`);
});
