import { randomUUID } from "node:crypto";
import { appendFile, rename, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import type { ServerResponse } from "node:http";
import type { Middleware } from "./http";

const codes = new WeakMap<ServerResponse, string>();
const logFile = path.resolve(process.env.MELD_DIAGNOSTIC_LOG || path.join(tmpdir(), `recast-diagnostics-${process.getuid?.() ?? "user"}.jsonl`));
if (logFile === "/playpen-jfs" || logFile.startsWith("/playpen-jfs/")) throw new Error("Keep diagnostic logs on node-local disk, outside /playpen-jfs.");
let pending = Promise.resolve();

export function diagnosticLogFile() { return logFile; }
export function diagnosticCode(response: ServerResponse, code: string) { codes.set(response, code); }

function routeName(url: string) {
  return new URL(url, "http://local").pathname
    .replace(/\b(?:project|job|build)-[a-f0-9-]{20,}\b/gi, ":id")
    .replace(/\b[0-9a-f]{8}-[0-9a-f-]{27,}\b/gi, ":id");
}

async function append(record: object) {
  try {
    if (((await stat(logFile).catch(() => null))?.size ?? 0) > 5_000_000) {
      await rename(logFile, `${logFile}.old`);
    }
    await appendFile(logFile, JSON.stringify(record) + "\n", { mode: 0o600 });
  } catch (error) {
    // Diagnostics must never break app requests. A one-line server warning is
    // enough to distinguish a logging failure from a missing request.
    console.error("Recast diagnostic log unavailable:", (error as NodeJS.ErrnoException).code || "write_failed");
  }
}

export const diagnosticMiddleware: Middleware = (request, response, next) => {
  if (!request.url?.startsWith("/api/")) return next();
  const id = randomUUID();
  const started = performance.now();
  response.setHeader("X-Diagnostic-Id", id);
  response.once("finish", () => {
    const record = {
      at: new Date().toISOString(), id, method: request.method,
      route: routeName(request.url || "/api/"), status: response.statusCode,
      durationMs: Math.round(performance.now() - started),
      ...(codes.has(response) ? { code: codes.get(response) } : {}),
    };
    pending = pending.then(() => append(record));
  });
  next();
};
