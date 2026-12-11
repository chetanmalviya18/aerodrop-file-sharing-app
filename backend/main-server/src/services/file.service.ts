import { Request, Response } from "express";
import Busboy from "busboy";
import crypto from "crypto";
import { v4 as uuidv4 } from "uuid";
import { FileRepository } from "../repositories/file.repository";
import { ChunkRepository } from "../repositories/chunk.repository";
import { StorageNodeService } from "./storageNode.service";
import { NotFoundError, GoneError, BadRequestError } from "../errors/errors";
import { logger } from "../utils/logger";
import { env } from "../config/env";
import { serializeBigInt } from "../utils/serializer";

const CHUNK_SIZE = 5 * 1024 * 1024; // 5MB

export interface UploadResult {
  link: string;
}

export class FileService {
  /**
   * Processes the incoming multipart request stream, splits the uploaded file into
   * chunks, replicates them to storage nodes, saves metadata.
   */
  static async upload(req: Request): Promise<UploadResult> {
    return new Promise((resolve, reject) => {
      const busboy = Busboy({ headers: req.headers });
      const publicId = uuidv4();

      let buffer = Buffer.alloc(0);
      let chunkIndex = 0;
      let totalSize = 0;
      const chunkResults: {
        node: string;
        filename: string;
        chunkIndex: number;
      }[] = [];
      let isFinalized = false;

      const processChunks = async () => {
        while (buffer.length >= CHUNK_SIZE) {
          const chunk = buffer.slice(0, CHUNK_SIZE);
          buffer = buffer.slice(CHUNK_SIZE);

          const currentIndex = chunkIndex++;
          logger.info(`[FileService] Processing chunk index ${currentIndex}`);

          const result = await StorageNodeService.uploadChunk(
            chunk,
            currentIndex,
          );
          chunkResults.push(...result);
        }
      };

      busboy.on("file", (fieldname, file, info) => {
        const { filename } = info;
        let isProcessing = false;

        file.on("data", async (data: Buffer) => {
          totalSize += data.length;
          buffer = Buffer.concat([buffer, data]);

          if (isProcessing) return;

          isProcessing = true;
          file.pause();

          try {
            await processChunks();
          } catch (err: any) {
            logger.error(err, "[FileService] Error during chunk processing");
            file.destroy(err);
            isFinalized = true;
            reject(err);
            return;
          } finally {
            isProcessing = false;
          }

          if (!file.destroyed) {
            file.resume();
          }
        });

        file.on("end", async () => {
          if (isFinalized) return;
          try {
            // Process any remaining chunks
            await processChunks();

            if (buffer.length > 0) {
              const result = await StorageNodeService.uploadChunk(
                buffer,
                chunkIndex++,
              );
              chunkResults.push(...result);
            }

            // Expiration (24 hours)
            const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

            // Save File metadata
            const fileRecord = await FileRepository.create({
              originalName: filename,
              size: BigInt(totalSize),
              publicId,
              expiresAt,
            });

            // Save Chunk metadata
            await ChunkRepository.createMany(
              chunkResults.map((c) => ({
                fileId: fileRecord.id,
                chunkIndex: c.chunkIndex,
                path: c.filename,
                node: c.node,
              })),
            );

            isFinalized = true;
            resolve({
              link: `${env.FRONTEND_URL}/file/${publicId}`,
            });
          } catch (err: any) {
            logger.error(err, "[FileService] Final file aggregation error");
            isFinalized = true;
            reject(err);
          }
        });
      });

      busboy.on("error", (err: any) => {
        if (!isFinalized) {
          isFinalized = true;
          reject(err);
        }
      });

      req.pipe(busboy);
    });
  }

  /**
   * Retrieves metadata of a file
   */
  static async getMetadata(idOrPublicId: string) {
    const file = await FileRepository.findByIdOrPublicId(idOrPublicId);
    if (!file) {
      throw new NotFoundError("File not found");
    }
    return {
      originalName: file.originalName,
      size: file.size.toString(),
    };
  }

  /**
   * Fetches all registered files
   */
  static async getAll() {
    const files = await FileRepository.getAllWithChunks();
    return serializeBigInt(files);
  }

  /**
   * Pipes the file chunks sequentially to the response stream with automatic replica failover.
   */
  static async download(idOrPublicId: string, res: Response): Promise<void> {
    const file = await FileRepository.findByIdOrPublicId(idOrPublicId);
    if (!file) {
      throw new NotFoundError("File not found");
    }

    if (new Date() > file.expiresAt) {
      throw new GoneError("This transfer link has expired");
    }

    // Group chunks by index to enable failover across replicas
    const chunksByIndex = new Map<number, typeof file.chunks>();
    for (const chunk of file.chunks) {
      if (!chunksByIndex.has(chunk.chunkIndex)) {
        chunksByIndex.set(chunk.chunkIndex, []);
      }
      chunksByIndex.get(chunk.chunkIndex)!.push(chunk);
    }

    const maxChunkIndex = Math.max(...Array.from(chunksByIndex.keys()));

    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${file.originalName}"`,
    );
    res.setHeader("Content-Type", "application/octet-stream");

    return new Promise<void>((resolve, reject) => {
      let currentChunkIndex = 0;

      const streamNextChunk = async () => {
        if (currentChunkIndex > maxChunkIndex) {
          res.end();
          resolve();
          return;
        }

        const chunkReplicas = chunksByIndex.get(currentChunkIndex);
        if (!chunkReplicas || chunkReplicas.length === 0) {
          reject(new Error(`Chunk at index ${currentChunkIndex} not found`));
          return;
        }

        // Try each replica in sequence until one successfully streams
        let lastError: any = null;
        for (const chunk of chunkReplicas) {
          try {
            const stream = await StorageNodeService.getChunkStream(
              chunk.path,
              chunk.node,
            );

            stream.on("end", () => {
              currentChunkIndex++;
              streamNextChunk();
            });

            stream.on("error", (streamErr) => {
              logger.error(
                `Stream error from node ${chunk.node} on chunk ${chunk.path}: ${streamErr.message}`,
              );
              // If we already started sending headers, we must abort the connection
              if (res.headersSent) {
                if (!res.destroyed) {
                  res.destroy();
                }
                reject(streamErr);
              }
            });

            stream.pipe(res, { end: false });
            return;
          } catch (err: any) {
            logger.warn(
              `Failed to stream chunk index ${currentChunkIndex} from node ${chunk.node}. Error: ${err.message}. Trying next replica.`,
            );
            lastError = err;
          }
        }

        // All replicas failed
        reject(
          lastError ||
            new Error(
              `Failed to retrieve chunk ${currentChunkIndex} from all replicas`,
            ),
        );
      };

      streamNextChunk();
    });
  }
}
