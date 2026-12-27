import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig({
  plugins: [
    react(),
    {
      name: "entrada-desenvolvimento",
      configureServer(server) {
        server.middlewares.use((req, _res, next) => {
          if (req.url === "/" || req.url === "/index.html")
            req.url = "/dev.html";
          next();
        });
      },
    },
  ],
  base: "./",
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
  build: {
    copyPublicDir: false,
    lib: {
      entry: "src/main.tsx",
      name: "MeuAtelie",
      formats: ["iife"],
      fileName: () => "app.js",
      cssFileName: "style",
    },
    cssCodeSplit: false,
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
});
