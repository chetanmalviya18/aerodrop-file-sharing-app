import "dotenv/config";

const getEnvOrThrow = (key: string, defaultValue?: string): string => {
  const value = process.env[key] || defaultValue;
  if (!value) {
    throw new Error(`Environment variable [${key}] is missing.`);
  }
  return value;
};

export const env = {
  PORT: parseInt(getEnvOrThrow("PORT", "2000"), 10),
  DATABASE_URL: getEnvOrThrow("DATABASE_URL"),
  FRONTEND_URL: getEnvOrThrow("FRONTEND_URL", "http://localhost:5173"),
  NODE_ENV: process.env.NODE_ENV || "development",
  LOCAL_DEV: process.env.LOCAL_DEV === "true",
};
