import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: "./",
  plugins: [react()],
  server: {
    host: "0.0.0.0",
    allowedHosts: [".e2b.app"],
  },
  build: {
    target: "es2022",
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules/three/examples")) return "three-addons";
          if (id.includes("node_modules/three")) return "three-core";
          if (id.includes("node_modules/@react-three")) return "r3f";
          if (id.includes("node_modules/react")) return "react-vendor";
        },
      },
    },
  },
});
