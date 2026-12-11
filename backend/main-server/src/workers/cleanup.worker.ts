import cron from "node-cron";
import { FileRepository } from "../repositories/file.repository";
import { ChunkRepository } from "../repositories/chunk.repository";
import { StorageNodeService } from "../services/storageNode.service";
import { logger } from "../utils/logger";

logger.info(`[Worker] Cleanup worker process started with PID: ${process.pid}`);

cron.schedule("* * * * *", async () => {
  logger.info("Running cleanup job...");

  try {
    const expiredFiles = await FileRepository.findExpired(new Date());

    if (expiredFiles.length === 0) {
      logger.info("No expired files found");
      return;
    }

    let deletedFileCount = 0;

    for (const file of expiredFiles) {
      logger.info(`Processing file ${file.id}`);

      let successCount = 0;
      let failedCount = 0;

      for (const chunk of file.chunks) {
        const nodeUrl = chunk.node;

        try {
          logger.info(`Deleting ${chunk.path} from ${nodeUrl}`);
          await StorageNodeService.deleteChunk(chunk.path, nodeUrl);
          logger.info(`Deleted from ${nodeUrl}`);
          successCount++;
        } catch (err: any) {
          // Treat 404 as success since chunk is already gone
          if (err.response?.status === 404) {
            logger.info(`Chunk already deleted from ${nodeUrl}`);
            successCount++;
            continue;
          }

          // Treat 500 (EPERM/locked files) as retriable - don't mark as failed
          if (err.response?.status === 500) {
            logger.warn(
              `Temporary error on ${nodeUrl} for ${chunk.path}: ${err.message}`
            );
            failedCount++;
            continue;
          }

          // If the node is completely unreachable (connection error)
          const isConnectionError = !err.response || ["ECONNREFUSED", "ETIMEOUT", "ENOTFOUND"].includes(err.code);
          if (isConnectionError) {
            const expiredDurationMs = Date.now() - new Date(file.expiresAt).getTime();
            if (expiredDurationMs > 30 * 60 * 1000) {
              logger.warn(
                `Node ${nodeUrl} unreachable for expired chunk ${chunk.path} (Expired for ${Math.round(expiredDurationMs / 60000)} mins). Force-clearing database metadata.`
              );
              successCount++;
              continue;
            }
          }

          logger.error(`Failed on ${nodeUrl} for ${chunk.path}: ${err.message}`);
          failedCount++;
        }
      }

      if (failedCount === 0) {
        // All chunks deleted successfully from physical nodes, now clean DB
        await ChunkRepository.deleteManyByFileId(file.id);
        await FileRepository.delete(file.id);

        deletedFileCount++;
        logger.info(
          `File ${file.id} fully cleaned (${successCount} replicas deleted)`
        );
      } else {
        logger.warn(
          `File ${file.id} has ${failedCount} chunks that couldn't be deleted. It will be retried in the next cleanup cycle.`
        );
      }
    }
    logger.info({
      deletedFiles: deletedFileCount,
      message: "Cleanup complete",
    });
  } catch (error) {
    logger.error(error, "Error occurred while running cleanup job");
  }
});
