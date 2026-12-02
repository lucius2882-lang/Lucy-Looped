// Expo's Metro setup, plus one private door: "@lucy/her" resolves to private/her.ts when her clip has been put there
// (npm run her -- <her clip>), and to the committed src/her/none.ts when it has not. private/ is never committed.
const fs = require("fs");
const path = require("path");
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);
const privateHer = path.join(__dirname, "private", "her.ts");
const noHer = path.join(__dirname, "src", "her", "none.ts");

config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === "@lucy/her") {
    return { type: "sourceFile", filePath: fs.existsSync(privateHer) ? privateHer : noHer };
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
