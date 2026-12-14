import { defineConfig } from "vite";
import { embedPlayerBundle } from "./scripts/player-bundle.mjs";
export default defineConfig({
  plugins: [embedPlayerBundle()],
  base: "/anim-album/",
  build: { sourcemap: false },
  worker: { format: "es" },
  server: { host: "127.0.0.1" },
});
