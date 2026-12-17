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

  fetch("/api/bootstrap", { headers: { Accept: "application/json" } })
    .then(function (resp) {
      if (!resp.ok) throw new Error("HTTP " + resp.status);
      return resp.json();
    })
    .then(function (data) {
      window.DATA = data;
      startApp();
    })
    .catch(function () {
      loadScript("js/data.js", startApp);
    });
})();
