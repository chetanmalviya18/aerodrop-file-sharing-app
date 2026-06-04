import { Request, Response, NextFunction } from "express";
import { FileService } from "../services/file.service";
import { BadRequestError } from "../errors/errors";

export class FileController {
  static async upload(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const contentType = req.headers["content-type"];
      if (!contentType || !contentType.includes("multipart/form-data")) {
        throw new BadRequestError("Request must be multipart/form-data");
      }

      const result = await FileService.upload(req);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  }

  static async getMetadata(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      if (!id) {
        throw new BadRequestError("File ID/Public ID is required");
      }

      const metadata = await FileService.getMetadata(id);
      res.status(200).json(metadata);
    } catch (err) {
      next(err);
    }
  }

  static async getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const files = await FileService.getAll();
      res.status(200).json(files);
    } catch (err) {
      next(err);
    }
  }

  static async download(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      if (!id) {
        throw new BadRequestError("File ID/Public ID is required");
      }

      await FileService.download(id, res);
    } catch (err) {
      if (res.headersSent) {
        if (!res.destroyed) {
          res.destroy();
        }
        return;
      }
      next(err);
    }
  }
}
