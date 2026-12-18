/* Загрузчик интерфейса: данные берутся с сервера (GET /api/bootstrap),
   при недоступности API — из локального демо-файла js/data.js.
   app.js подключается после того, как window.DATA готов. */
(function () {
  "use strict";

  function loadScript(src, next) {
    var s = document.createElement("script");
    s.src = src;
    s.onload = next;
    document.body.appendChild(s);
  }

  function startApp() {
    loadScript("js/app.js");
  }

  function useDemoData() {
    if (window.__DEMO_FALLBACK__) return;
    window.__DEMO_FALLBACK__ = true;
    loadScript("js/data.js", startApp);
  }

  /* Статическое открытие файла (file://) — сразу демо-данные, без API. */
  if (window.location.protocol === "file:") {
    useDemoData();
    return;
  }

  /* Если сервер «висит» дольше 3 секунд — тоже уходим в демо-режим. */
  var timer = window.setTimeout(useDemoData, 3000);

  fetch("/api/bootstrap", { headers: { Accept: "application/json" } })
    .then(function (resp) {
      if (!resp.ok) throw new Error("HTTP " + resp.status);
      return resp.json();
    })
    .then(function (data) {
      if (window.__DEMO_FALLBACK__) return; /* демо уже подключился */
      window.clearTimeout(timer);
      window.DATA = data;
      startApp();
    })
    .catch(function () {
      window.clearTimeout(timer);
      useDemoData();
    });
})();
