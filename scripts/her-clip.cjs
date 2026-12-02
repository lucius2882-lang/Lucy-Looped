#!/usr/bin/env node
// Puts her clip where git never looks (private/) and points the app at it. Nothing leaves the machine.
//   npm run her -- /path/to/her-clip.mp4    put her clip in (.mp4, .mov or .m4v)
//   npm run her -- --remove                 take it out again
const fs = require("fs");
const path = require("path");

const dir = path.join(__dirname, "..", "private");
const arg = process.argv[2];

const CLIPS = ["her.mp4", "her.mov", "her.m4v"];
const clear = () => { for (const f of [...CLIPS, "her.ts"]) fs.rmSync(path.join(dir, f), { force: true }); };

if (arg === "--remove") {
  clear();
  console.log("Her clip is out of private/. The app draws her bubble again (restart with: npx expo start -c).");
  process.exit(0);
}
if (!arg || !fs.existsSync(arg) || !/\.(mp4|mov|m4v)$/i.test(arg)) {
  console.error("Usage: npm run her -- <path to her clip (.mp4, .mov or .m4v)>   |   npm run her -- --remove");
  process.exit(1);
}
fs.mkdirSync(dir, { recursive: true });
clear(); // one clip at a time
const ext = path.extname(arg).toLowerCase();
fs.copyFileSync(arg, path.join(dir, `her${ext}`));
fs.writeFileSync(path.join(dir, "her.ts"),
  `// Private: git ignores this folder. Made by scripts/her-clip.cjs.\nexport const HER_CLIP: number | null = require("./her${ext}");\n`);
console.log("Her clip is in private/ (never committed). Restart the app with: npx expo start -c");
