import { defineConfig } from "vite";
export default defineConfig({
  base: "/anim-album/",
  build: { sourcemap: false },
  server: { host: "127.0.0.1" },
});
