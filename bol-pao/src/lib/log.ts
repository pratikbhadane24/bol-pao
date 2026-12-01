type Level = "info" | "warn" | "error";

function write(level: Level, msg: string, ctx?: object): void {
  const line = JSON.stringify({ level, msg, ...ctx, at: new Date().toISOString() });
  if (level === "error") {
    console.error(line);
  } else if (level === "warn") {
    console.warn(line);
  } else {
    console.info(line);
  }
}

export const log = {
  info: (msg: string, ctx?: object) => write("info", msg, ctx),
  warn: (msg: string, ctx?: object) => write("warn", msg, ctx),
  error: (msg: string, ctx?: object) => write("error", msg, ctx),
};
