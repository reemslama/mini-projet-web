import { readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

const outdir = path.join(process.cwd(), "dist");
await rm(outdir, { recursive: true, force: true });

const entrypoints = [...new Bun.Glob("src/**/*.html").scanSync()];

const result = await Bun.build({
  entrypoints,
  outdir,
  minify: true,
  target: "browser",
  sourcemap: "linked",
  define: {
    "process.env.NODE_ENV": JSON.stringify("production"),
  },
});

// Use root-relative asset URLs so nested SPA routes (/challenges/:id) load
// the JS/CSS bundles from / instead of /challenges/.
const htmlPath = path.join(outdir, "index.html");
const html = await readFile(htmlPath, "utf8");
await writeFile(htmlPath, html.replace(/(href|src)="\.\//g, '$1="/'));

for (const output of result.outputs) {
  console.log(
    ` ${path.relative(process.cwd(), output.path)}  ${(output.size / 1024).toFixed(1)} KB`,
  );
}
