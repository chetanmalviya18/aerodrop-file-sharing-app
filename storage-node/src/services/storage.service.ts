import fs from "fs";
import path from "path";
import { logger } from "../utils/logger";

export class StorageService {
  private static storageDir = path.join(process.cwd(), "storage");

  /**
   * Ensures the storage directory exists on start
   */
  static init() {
    if (!fs.existsSync(this.storageDir)) {
      fs.mkdirSync(this.storageDir, { recursive: true });
      logger.info(`[StorageService] Created storage directory: ${this.storageDir}`);
    } else {
      logger.info(`[StorageService] Storage directory verified: ${this.storageDir}`);
    }
  }

  /**
   * Resolves the full path to a chunk file
   */
  static getChunkPath(filename: string): string {
    return path.join(this.storageDir, filename);
  }

  /**
   * Verifies if a chunk file exists locally
   */
  static chunkExists(filename: string): boolean {
    const filePath = this.getChunkPath(filename);
    return fs.existsSync(filePath);
  }

  /**
   * Deletes a chunk file with EPERM retry logic
   */
  static async deleteChunk(
    filename: string,
    maxRetries = 3,
    delayMs = 100
  ): Promise<void> {
    const filePath = this.getChunkPath(filename);

    if (!fs.existsSync(filePath)) {
      throw new Error(`File not found: ${filePath}`);
    }

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        await fs.promises.unlink(filePath);
        logger.info(`[StorageService] Deleted chunk: ${filePath}`);
        return;
      } catch (err: any) {
        if (err.code === "EPERM" && attempt < maxRetries) {
          logger.warn(
            `[StorageService] File locked, retry ${attempt}/${maxRetries} in ${delayMs}ms`
          );
          await new Promise((resolve) => setTimeout(resolve, delayMs));
        } else {
          throw err;
        }
      }
    }
  }
}
