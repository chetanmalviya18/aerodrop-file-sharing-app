import axios from "axios";
import FormData from "form-data";
import { Readable } from "stream";
import { getNextNode } from "../config/loadBalancer";
import { logger } from "../utils/logger";

export class StorageNodeService {
  /**
   * Uploads a chunk buffer to multiple nodes to satisfy replication requirements
   */
  static async uploadChunk(
    chunk: Buffer,
    chunkIndex: number,
    replicationFactor = 2
  ): Promise<{ node: string; filename: string; chunkIndex: number }[]> {
    // Fetch 3 candidate nodes from the load balancer
    const nodes = getNextNode(3);
    const results: { node: string; filename: string; chunkIndex: number }[] = [];

    for (const node of nodes) {
      try {
        const form = new FormData();
        form.append("chunk", Readable.from(chunk), {
          filename: `chunk_${chunkIndex}`,
        });

        logger.info(`[StorageNodeService] Uploading chunk ${chunkIndex} to node ${node}`);

        const res = await axios.post(`${node}/storage/upload`, form, {
          headers: form.getHeaders(),
          maxBodyLength: Infinity,
          maxContentLength: Infinity,
          timeout: 10000,
        });

        results.push({
          node,
          filename: res.data.file,
          chunkIndex,
        });

        if (results.length >= replicationFactor) {
          break;
        }
      } catch (err: any) {
        logger.error(
          `[StorageNodeService] Upload of chunk ${chunkIndex} to node ${node} failed: ${err.message}`
        );
      }
    }

    if (results.length < replicationFactor) {
      throw new Error(
        `Failed to replicate chunk ${chunkIndex}. Required ${replicationFactor} replicas, but only achieved ${results.length}.`
      );
    }

    return results;
  }

  /**
   * Fetches the chunk read stream from a storage node
   */
  static async getChunkStream(chunkPath: string, nodeUrl: string): Promise<Readable> {
    logger.info(`[StorageNodeService] Fetching chunk ${chunkPath} from node ${nodeUrl}`);
    const response = await axios.get(`${nodeUrl}/storage/chunk/${chunkPath}`, {
      responseType: "stream",
      timeout: 10000,
    });
    return response.data;
  }

  /**
   * Deletes a chunk from a storage node
   */
  static async deleteChunk(chunkPath: string, nodeUrl: string): Promise<void> {
    logger.info(`[StorageNodeService] Requesting deletion of ${chunkPath} from ${nodeUrl}`);
    await axios.delete(`${nodeUrl}/storage/chunk/${chunkPath}`, {
      timeout: 5000,
    });
  }
}
