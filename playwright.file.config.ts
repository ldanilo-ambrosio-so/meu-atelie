import path from "node:path";
import { pathToFileURL } from "node:url";
import { defineConfig } from "@playwright/test";
import base from "./playwright.config";
process.env.ATELIE_FILE_URL = pathToFileURL(path.resolve("index.html")).href;
export default defineConfig({
  ...base,
  webServer: undefined,
  use: { ...base.use, baseURL: undefined },
});
