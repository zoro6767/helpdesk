/* Клиент REST API. Все вызовы — «выстрелили и забыли»: интерфейс не ждёт
   ответа сервера и не ломается без бэкенда (демо-режим на js/data.js). */
window.API = (function () {
  "use strict";

  var BASE = "/api";

  function enabled() {
    return window.location.protocol !== "file:";
  }

  function send(method, path, payload) {
    if (!enabled()) return;
    try {
      fetch(BASE + path, {
        method: method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload || {})
      }).catch(function () { /* сервер недоступен — работаем локально */ });
    } catch (err) { /* fetch недоступен */ }
  }

  function directionOf(call) {
    return call.direction === "outgoing" ? "out" : "in";
  }

  function priorityOf(call) {
    return call.priority === "normal" || !call.priority ? "middle" : call.priority;
  }

  return {
    /* Новое обращение в очереди (входящий симуляции или исходящий набор) */
    callCreated: function (call) {
      send("POST", "/calls", {
        id: call.id,
        employeeId: call.employeeId || null,
        phone: call.phone,
        direction: directionOf(call),
        priority: priorityOf(call),
        reason: call.reason,
        category: call.category,
        channel: call.channel,
        waitingSince: call.waitingSince,
        attempts: call.attempts || 1
      });
    },

    /* Подключение к звонку */
    callStarted: function (call) {
      send("POST", "/calls/" + encodeURIComponent(call.id) + "/start", {
        reason: call.reason
      });
    },

    /* Исходящий звонок создаётся и сразу активируется */
    outgoingStarted: function (call) {
      this.callCreated(call);
      this.callStarted(call);
    },

    /* Завершение звонка: заявка закрывается с результатом */
    callFinished: function (call, record) {
      var path = "/calls/" + encodeURIComponent(call.id);
      if (record.result === "escalated") {
        send("POST", path + "/transfer", {
          transferTo: record.transferTo || "Вторая линия",
          operator: record.operator,
          notes: record.notes,
          duration: record.duration,
          ticket: record.ticket,
          kbUsed: record.kbUsed
        });
      } else {
        send("POST", path + "/finish", {
          result: record.result,
          operator: record.operator,
          notes: record.notes,
          duration: record.duration,
          ticket: record.ticket,
          itiliumStatus: record.itiliumStatus,
          kbUsed: record.kbUsed,
          finishedAt: Date.now()
        });
      }
    },

    /* Перевод звонка из очереди до подключения */
    callTransferred: function (call, target) {
      send("POST", "/calls/" + encodeURIComponent(call.id) + "/transfer", {
        transferTo: target.name + " (" + target.person + ")",
        operator: "А. Соколова",
        notes: "Переведён на " + target.name + " (" + target.person + ") до подключения.",
        duration: 0
      });
    },

    /* Просмотр статьи базы знаний */
    articleViewed: function (id) {
      send("POST", "/articles/" + encodeURIComponent(id) + "/view", {});
    },

    /* Запись в журнал смены (панель дежурного) */
    logEvent: function (event) {
      send("POST", "/events", {
        at: event.at,
        kind: event.kind,
        title: event.title,
        note: event.note
      });
    },

    /* Статус оператора (пауза/возврат на линию) */
    operatorStatus: function (op) {
      send("PATCH", "/operators/" + encodeURIComponent(op.id), {
        status: op.status,
        statusSince: op.statusSince,
        statusReason: op.statusReason || ""
      });
    },

    /* Назначение исполнителя и закрытие обращения */
    requestUpdated: function (id, patchBody) {
      send("PATCH", "/requests/" + encodeURIComponent(id), patchBody);
    }
  };
})();
