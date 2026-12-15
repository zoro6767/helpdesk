/* Экспорт демо-данных фронтенда (static/js/data.js) в seed/seed.json.
   Используется для первоначального заполнения тестовой базы данных.
   Запуск: node scripts/export_seed.js */
const fs = require("fs");
const path = require("path");

const src = fs.readFileSync(
  path.join(__dirname, "..", "static", "js", "data.js"),
  "utf8"
);

const sandboxWindow = {};
new Function("window", src)(sandboxWindow);

const outDir = path.join(__dirname, "..", "seed");
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(
  path.join(outDir, "seed.json"),
  JSON.stringify(sandboxWindow.DATA, null, 1)
);
console.log("seed.json записан. Разделы:", Object.keys(sandboxWindow.DATA).join(", "));
