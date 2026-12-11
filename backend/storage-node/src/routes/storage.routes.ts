import { Router } from "express";
import multer from "multer";
import { StorageController } from "../controllers/storage.controller";
import { StorageService } from "../services/storage.service";

const router = Router();

// Setup Multer to upload directly to the resolved storage path
const upload = multer({ dest: StorageService.getChunkPath("") });

router.post("/upload", upload.single("chunk"), StorageController.uploadChunk);
router.get("/chunk/:filename", StorageController.getChunk);
router.delete("/chunk/:filename", StorageController.deleteChunk);

export default router;
