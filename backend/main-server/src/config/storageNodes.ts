import "dotenv/config";

const isDev = process.env.NODE_ENV === "development" || process.env.LOCAL_DEV === "true";
const inDocker = process.env.RUNNING_IN_DOCKER === "true";

export const STORAGE_NODES = (isDev && !inDocker)
  ? [
      "http://localhost:4001",
      "http://localhost:4002",
      "http://localhost:4003",
    ]
  : [
      "http://storage1:4000",
      "http://storage2:4000",
      "http://storage3:4000",
    ];
