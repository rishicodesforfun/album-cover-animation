import { build } from "esbuild";
import { fileURLToPath } from "node:url";

const entry = fileURLToPath(new URL("../src/embed/player.js", import.meta.url));
export function embedPlayerBundle() {
  let base = "/";
  const compile = async () =>
    (
      await build({
        entryPoints: [entry],
        bundle: true,
        minify: true,
        write: false,
        format: "esm",
        target: "es2022",
        legalComments: "inline",
      })
    ).outputFiles[0].contents;

  return {
    name: "phanim-player-bundle",
    configResolved(config) {
      base = config.base;
    },
    async generateBundle() {
      this.emitFile({
        type: "asset",
        fileName: "phanim-player.js",
        source: await compile(),
      });
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (req.url.split("?")[0] !== base + "phanim-player.js") return next();
        try {
          const contents = await compile();
          res.setHeader("Content-Type", "application/javascript");
          res.setHeader("Access-Control-Allow-Origin", "*");
          res.end(Buffer.from(contents));
        } catch (error) {
          next(error);
        }
      });
    },
  };
}
