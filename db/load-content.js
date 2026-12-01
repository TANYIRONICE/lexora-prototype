const fs = require("fs");
const path = require("path");
const vm = require("vm");

const FILES = ["content.js", "curriculum-anglo.js", "curriculum-franco.js"];

module.exports = function loadContent() {
  const window = {};
  const ctx = vm.createContext({ window, console });
  for (const file of FILES) vm.runInContext(fs.readFileSync(path.join(__dirname, "..", file), "utf8"), ctx, { filename: file });
  return window.LEXORA_CONTENT;
};
