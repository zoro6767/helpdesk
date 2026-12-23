/* Проверка совместимости: формат /api/bootstrap совпадает с demo DATA (data.js),
   на котором работает интерфейс. Запуск: node scripts/check_compat.js */
const fs = require("fs");
const path = require("path");

const src = fs.readFileSync(path.join(__dirname, "..", "static", "js", "data.js"), "utf8");
const w = {};
new Function("window", src)(w);
const demo = w.DATA;

fetch("http://127.0.0.1:8000/api/bootstrap")
  .then((r) => r.json())
  .then((api) => {
    let fail = 0;
    const keys = (o) => Object.keys(o).sort().join(",");
    const eq = (name, a, b) => {
      const ok = a === b;
      if (!ok) fail++;
      console.log((ok ? "OK  " : "FAIL") + " " + name + (ok ? "" : "\n  demo: " + a + "\n  api : " + b));
    };
    // API может добавлять служебные поля (state) — проверяем, что demo ⊆ api
    const sup = (name, a, b) => {
      const missing = String(a).split(",").filter((k) => !String(b).split(",").includes(k));
      const ok = missing.length === 0;
      if (!ok) fail++;
      console.log((ok ? "OK  " : "FAIL") + " " + name + (ok ? "" : "\n  нет в api: " + missing.join(",")));
    };
    eq("sections", keys(demo), keys(api));
    eq("employee", keys(demo.employees[0]), keys(api.employees[0]));
    eq("ticket", keys(demo.employees[0].tickets[0]), keys(api.employees[0].tickets[0]));
    eq("article", keys(demo.articles[0]), keys(api.articles[0]));
    eq("queue call", keys(demo.initialQueue[0]), keys(api.initialQueue[0]));
    eq("operator", keys(demo.operators[0]), keys(api.operators[0]));
    eq("analyticsDaily", keys(demo.analyticsDaily[0]), keys(api.analyticsDaily[0]));
    eq("analyticsHourly", keys(demo.analyticsHourly[0]), keys(api.analyticsHourly[0]));
    sup("history item", keys(demo.initialHistory[0]), keys(api.initialHistory.find((h) => demo.initialHistory.some((d) => d.id === h.id))));
    eq("request item", keys(demo.requests[0]), keys(api.requests[0]));
    eq("counts requests", demo.requests.length, api.requests.length);
    eq("counts employees", demo.employees.length, api.employees.length);
    eq("counts articles", demo.articles.length, api.articles.length);
    eq("counts operators", demo.operators.length, api.operators.length);
    process.exit(fail ? 1 : 0);
  })
  .catch((e) => { console.error("ERROR", e.message); process.exit(2); });
