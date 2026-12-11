import express from "express";
import { getLogs } from "../../infrastructure/logging/logger";

const router = express.Router();

router.get("/", (req, res) => {
  res.json(getLogs());
});

export default router;
