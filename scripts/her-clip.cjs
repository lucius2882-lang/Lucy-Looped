#!/usr/bin/env node
// Puts her look where git never looks (private/) and points the app at it. Nothing leaves the machine.
//   npm run her -- /path/to/her-look/        a look folder: look.json, her-look.mp4, and if made, her-poster.jpg and mouth-sheet.png
//                                            (look.json may carry the path her mouth follows as her head moves)
//   npm run her -- /path/to/her-clip.mp4     just a clip (.mp4, .mov or .m4v): she shows in her bubble, her mouth still
//   npm run her -- --remove                  take it out again
const fs = require("fs");
const path = require("path");

const dir = path.join(__dirname, "..", "private");
const arg = process.argv[2];
const OURS = /^(her(-look)?\.(mp4|mov|m4v)|her-poster\.(jpg|png)|mouth-sheet\.png|look\.json|her\.ts)$/;
const clear = () => {
  if (!fs.existsSync(dir)) return;
  for (const f of fs.readdirSync(dir)) if (OURS.test(f)) fs.rmSync(path.join(dir, f), { force: true });
};
const usage = () => {
  console.error("Usage: npm run her -- <her look folder | her clip (.mp4, .mov or .m4v)>   |   npm run her -- --remove");
  process.exit(1);
};
const header = "// Private: git ignores this folder. Made by scripts/her-clip.cjs.\nimport type { HerLook } from \"../src/her/types\";\n\n";

if (arg === "--remove") {
  clear();
  console.log("Her look is out of private/. The app draws her bubble again (restart with: npx expo start -c).");
  process.exit(0);
}
if (!arg || !fs.existsSync(arg)) usage();
fs.mkdirSync(dir, { recursive: true });

if (fs.statSync(arg).isDirectory()) {
  const need = ["look.json", "her-look.mp4"];
  for (const f of need) if (!fs.existsSync(path.join(arg, f))) { console.error(`The look folder needs ${need.join(" and ")}.`); process.exit(1); }
  const look = JSON.parse(fs.readFileSync(path.join(arg, "look.json"), "utf8"));
  const num = v => (typeof v === "number" && Number.isFinite(v) ? v : (console.error("look.json has a value that is not a number."), process.exit(1)));
  clear(); // one look at a time
  const copy = f => { fs.copyFileSync(path.join(arg, f), path.join(dir, f)); return f; };
  copy("her-look.mp4");
  const poster = fs.existsSync(path.join(arg, "her-poster.jpg")) ? copy("her-poster.jpg") : null;
  const sheet = look.mouth && fs.existsSync(path.join(arg, "mouth-sheet.png")) ? copy("mouth-sheet.png") : null;
  const f = look.face;
  let ts = header + "export const HER: HerLook | null = {\n";
  ts += "  clip: require(\"./her-look.mp4\"),\n";
  ts += `  loop: ${num(look.loop)},\n`;
  if (poster) ts += `  poster: require("./${poster}"),\n`;
  ts += `  face: { x: ${num(f.x)}, y: ${num(f.y)}, r: ${num(f.r)} },\n`;
  if (sheet) {
    const m = look.mouth;
    const shapes = m.shapes.filter(s => /^[a-z0-9]{1,3}$/.test(s));
    ts += `  mouth: { x: ${num(m.x)}, y: ${num(m.y)}, w: ${num(m.w)}, h: ${num(m.h)}, sheet: require("./mouth-sheet.png"),\n`;
    const from = m.from.map(num);
    ts += `    shapes: ${JSON.stringify(shapes)} as NonNullable<HerLook["mouth"]>["shapes"], from: [${from.join(", ")}]`;
    if (m.path) {
      const p = m.path, n = Array.isArray(p.dx) ? p.dx.length : 0;
      const list = (a, name) => (Array.isArray(a) && a.length === n && n > 0 ? a.map(num)
        : (console.error(`look.json's mouth path needs ${name}, one number per frame.`), process.exit(1)));
      const row = list(p.row, "row");
      if (row.some(r => !Number.isInteger(r) || r < 0 || r >= from.length)) { console.error("look.json's mouth path names a row the sheet does not have."); process.exit(1); }
      const path = { fps: num(p.fps), px: num(p.px), py: num(p.py), dx: list(p.dx, "dx"), dy: list(p.dy, "dy"), turn: list(p.turn, "turn"), row };
      ts += `,\n    path: ${JSON.stringify(path)}`;
    }
    ts += " },\n";
  }
  ts += "};\n";
  fs.writeFileSync(path.join(dir, "her.ts"), ts);
  console.log(`Her look is in private/ (never committed)${sheet ? `, with her mouth${look.mouth.path ? " following her head" : ""}` : ""}. Restart the app with: npx expo start -c`);
  process.exit(0);
}

if (!/\.(mp4|mov|m4v)$/i.test(arg)) usage();
clear(); // one look at a time
const ext = path.extname(arg).toLowerCase();
fs.copyFileSync(arg, path.join(dir, `her${ext}`));
fs.writeFileSync(path.join(dir, "her.ts"), header +
  `// Just a clip: she is framed on its middle, and her mouth does not move.\nexport const HER: HerLook | null = { clip: require("./her${ext}"), loop: 0, face: { x: 0.5, y: 0.45, r: 0.3 } };\n`);
console.log("Her clip is in private/ (never committed). Restart the app with: npx expo start -c");
