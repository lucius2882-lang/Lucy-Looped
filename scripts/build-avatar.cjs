const path = require("node:path");
const fs = require("node:fs/promises");
const { build } = require("esbuild");

async function main() {
  const root = path.resolve(__dirname, "..");
  const { outputFiles: [bundle] } = await build({
    entryPoints: [path.join(root, "src/scene/webview.js")],
    bundle: true,
    minify: true,
    platform: "browser",
    target: "safari16",
    write: false,
  });
  const artwork = await fs.readFile(path.join(root, "assets/lucy-companions.png"));
  const dataUrl = JSON.stringify("data:image/png;base64," + artwork.toString("base64"));
  const script = bundle.text.replace(/^[ \t]+|[ \t]+$/gm, "").replace(/<\/script/gi, "<\\/script");
  await fs.writeFile(path.join(root, "assets/lucy-scene.html"),
    `<!doctype html><html data-scene="characters"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body,#scene{background:transparent;width:100%;height:100%;margin:0;overflow:hidden}</style><div id="scene"></div><script>window.lucyArtwork=${dataUrl};${script}</script></html>`);
}
main().catch(error => { console.error(error); process.exitCode = 1; });
