import { prisma } from "../config/prisma";

export class ChunkRepository {
  static async createMany(
    chunks: {
      fileId: string;
      chunkIndex: number;
      path: string;
      node: string;
    }[]
  ) {
    return prisma.chunk.createMany({
      data: chunks,
    });
  }

  static async deleteManyByFileId(fileId: string) {
    return prisma.chunk.deleteMany({
      where: { fileId },
    });
  }
}
