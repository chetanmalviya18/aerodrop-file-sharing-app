import { NextFunction, Router, Request, Response } from "express";
import { FileController } from "../controllers/file.controller";

const router = Router();

const noTimeOut = (req: Request, res: Response, next: NextFunction) => {
  req.setTimeout(0);
  res.setTimeout(0);
  next();
};

router.get("/", FileController.getAll);
router.get("/metadata/:id", FileController.getMetadata);
router.post("/upload", noTimeOut, FileController.upload);
router.get("/download/:id", FileController.download);

export default router;
