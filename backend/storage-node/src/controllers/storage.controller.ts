import { Request, Response, NextFunction } from "express";
import path from "path";
import { StorageService } from "../services/storage.service";
import { logger } from "../utils/logger";

export class StorageController {
  /**
   * Confirms upload and returns stored filename
   */
  static uploadChunk(req: Request, res: Response): void {
    if (!req.file) {
      res.status(400).json({ message: "No file chunk uploaded" });
      return;
    }
    logger.info(`[StorageController] Received chunk upload: ${req.file.filename}`);
    res.json({ message: "Chunk stored", file: req.file.filename });
  }

  /**
   * Serves file chunk stream
   */
  static getChunk(req: Request, res: Response): void {
    const filename = req.params.filename as string;

    if (!StorageService.chunkExists(filename)) {
      logger.warn(`[StorageController] Chunk not found: ${filename}`);
      res.status(404).json({ message: "Chunk not found" });
      return;
    }

    const fullPath = StorageService.getChunkPath(filename);
    logger.info(`[StorageController] Serving chunk: ${filename}`);
    res.sendFile(path.resolve(fullPath));
  }

  /**
   * Triggers retry-based chunk deletion
   */
  static async deleteChunk(req: Request, res: Response): Promise<void> {
    const filename = req.params.filename as string;
    logger.info(`[StorageController] Request to delete chunk: ${filename}`);

    if (!StorageService.chunkExists(filename)) {
      logger.warn(`[StorageController] Chunk to delete not found: ${filename}`);
      res.status(404).json({ message: "Chunk not found" });
      return;
    }

    try {
      await StorageService.deleteChunk(filename);
      res.json({ message: "Chunk deleted successfully" });
    } catch (err: any) {
      logger.error(`[StorageController] Failed to delete chunk ${filename}: ${err.message}`);
      res.status(500).json({ message: "Error deleting chunk" });
    }
  }
}
