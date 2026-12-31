import { fileURLToPath, URL } from "node:url";

import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import vuetify from "vite-plugin-vuetify";
import vueDevTools from "vite-plugin-vue-devtools";

import { authProxyOptions } from "./server/authProxy";
import { staticHostPlugin } from "./server/staticHostPlugin";

const authProxy = {
  "/auth": authProxyOptions(process.env),
  "/mcp": authProxyOptions(process.env),
};

// https://vite.dev/config/
export default defineConfig({
  plugins: [staticHostPlugin(), vue(), vuetify(), vueDevTools()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  server: {
    proxy: authProxy,
  },
  preview: {
    host: true,
    allowedHosts: true,
    // process.env works cross-platform; bash ${PORT:-4173} does not on Windows.
    port: Number(process.env.PORT) || 4173,
    proxy: authProxy,
  },
});
