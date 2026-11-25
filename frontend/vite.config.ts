import { referenceAppsApi } from "../backend/src/reference-apps";
import { servingMiddleware } from "../backend/src/serving";
import { diagnosticMiddleware } from "../backend/src/diagnostics";
import { visualDesignApi, VisualDesignService } from "../backend/src/visual-designs";
import { accountApi, AccountService } from "../backend/src/accounts";
import { workflowApi } from "./server/workflow";
import path from "node:path";
import { SignalsStore } from "../backend/src/adapters/signals";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig(({ mode }) => {
  const env = {
    ...loadEnv(mode, process.cwd(), ""),
    ...process.env,
  } as Record<string, string>;
  const cache = path.join(process.cwd(), ".meld-cache");
  const signals = new SignalsStore(path.join(cache, "signals"));
  for (const key of ["MELD_CODEX_BIN", "MELD_BUILD_PROVIDER", "MELD_CODEX_BUILD_MODEL", "MELD_CLAUDE_BUILD_MODEL", "MELD_ANDROID_ADB"]) if (env[key]) process.env[key] = env[key];
  return {
    plugins: [
      react(),
      { name: "recast-diagnostics", configureServer(server) { server.middlewares.use(diagnosticMiddleware); }, configurePreviewServer(server) { server.middlewares.use(diagnosticMiddleware); } },
      { name: "recast-health", configureServer(server) { server.middlewares.use(servingMiddleware(process.cwd(), false)); }, configurePreviewServer(server) { server.middlewares.use(servingMiddleware(process.cwd(), true)); } },
      accountApi(new AccountService(path.join(cache, "model-selection.json"))),
      visualDesignApi(new VisualDesignService(path.join(cache, "visual-designs")), new AccountService(path.join(cache, "model-selection.json"))),
      workflowApi(env, process.cwd(), signals),
      referenceAppsApi(env, process.cwd(), signals),
    ],
    // Compile output is imported by the server configuration. Watching each
    // emitted module causes overlapping restarts and permanent 504 responses.
    // Restart the launcher explicitly after changing backend implementation.
    optimizeDeps: { entries: ["index.html"] },
    server: { watch: { ignored: ["**/.meld-cache/**", "**/test-results/**", "**/playwright-report/**", "**/pipeline/dist/**"] } },
  };
});
