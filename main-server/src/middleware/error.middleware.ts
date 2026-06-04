import { Request, Response, NextFunction } from "express";
import { AppError } from "../errors/errors";

export const globalErrorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  // Use pino-http or logger if available
  if (req.log) {
    req.log.error(err, "ERROR 💥");
  } else {
    console.error("ERROR 💥:", err);
  }

  // Multer Error
  if (err.name === "MulterError") {
    return res.status(400).json({
      status: "fail",
      message: "File upload error: " + err.message,
    });
  }

  // Custom Error
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      status: "fail",
      message: err.message,
    });
  }

  // Unknown Error
  return res.status(500).json({
    status: "error",
    message: err.message || "Something went wrong",
  });
};
