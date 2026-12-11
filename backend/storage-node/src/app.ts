import express from "express";
import cors from "cors";
import storageRouter from "./routes/storage.routes";
import { StorageService } from "./services/storage.service";

const app = express();

// Initialize local physical storage dir
StorageService.init();

app.use(cors({ origin: "*" }));
app.use(express.json());

// Routes
app.use("/storage", storageRouter);

app.get("/health", (req, res) => {
  res.status(200).json({ status: "OK" });
});

export { app };
