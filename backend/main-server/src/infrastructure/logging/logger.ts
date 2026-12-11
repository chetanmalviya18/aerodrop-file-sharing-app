import pino from "pino";

const isProd = process.env.NODE_ENV === "production";

const logBuffer: { time: string; message: string }[] = [];

export const getLogs = () => logBuffer;

// Monkey-patch process.stdout.write to capture all logs (Pino, Express HTTP logs, Prisma DB queries, etc.)
const originalWrite = process.stdout.write.bind(process.stdout);
process.stdout.write = (chunk: any, encoding?: any, callback?: any): boolean => {
  const rawLog = chunk.toString().trim();
  if (rawLog) {
    // Strip ANSI escape codes
    const cleanMsg = rawLog.replace(/[\u001b\u009b][[()#;?]*(?:[0-9]{1,4}(?:;[0-9]{0,4})*)?[0-9A-ORZcf-nqry=><]/g, "");
    
    let message = cleanMsg;
    let timeStr = new Date().toLocaleTimeString();

    try {
      // Check if it's structured JSON log
      const parsed = JSON.parse(cleanMsg);
      timeStr = parsed.time ? new Date(parsed.time).toLocaleTimeString() : timeStr;
      message = parsed.msg || cleanMsg;
    } catch {
      // It's pretty-printed console log (contains "[time] message")
      const timeMatch = cleanMsg.match(/\[(.*?)\]/);
      if (timeMatch) {
        timeStr = timeMatch[1];
        message = cleanMsg.replace(/\[.*?\]/, "").trim();
      }
    }

    logBuffer.push({
      time: timeStr,
      message: message,
    });

    if (logBuffer.length > 100) {
      logBuffer.shift();
    }
  }
  return originalWrite(chunk, encoding, callback);
};

export const logger = pino({
  level: "info",
  ...(isProd
    ? {}
    : {
        transport: {
          target: "pino-pretty",
          options: {
            colorize: true,
            translateTime: "SYS:standard",
          },
        },
      }),
});

export const workLogger = logger.child({
  service: "cleanup-worker",
});
