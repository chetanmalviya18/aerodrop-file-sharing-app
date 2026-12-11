import { app } from "./app";
import { logger } from "./utils/logger";

const PORT = process.env.PORT || 4001;

app.listen(PORT, () => {
  logger.info(`[StorageNode] Server is running on port ${PORT}`);
});
