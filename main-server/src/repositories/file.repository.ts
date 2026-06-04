import { prisma } from "../config/prisma";

export class FileRepository {
  static async findByIdOrPublicId(idOrPublicId: string) {
    return prisma.file.findFirst({
      where: {
        OR: [{ publicId: idOrPublicId }, { id: idOrPublicId }],
      },
      include: { chunks: true },
    });
  }

  static async create(data: {
    originalName: string;
    size: bigint;
    publicId: string;
    expiresAt: Date;
  }) {
    return prisma.file.create({
      data,
    });
  }

  static async getAllWithChunks() {
    return prisma.file.findMany({
      orderBy: { createdAt: "desc" },
      include: { chunks: true },
    });
  }

  static async delete(id: string) {
    return prisma.file.delete({
      where: { id },
    });
  }

  static async findExpired(date: Date) {
    return prisma.file.findMany({
      where: {
        expiresAt: { lt: date },
      },
      include: { chunks: true },
    });
  }
}
