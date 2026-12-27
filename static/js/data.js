/* HelpDesk L1 — демонстрационные данные.
   Всё, что здесь описано, заменяется реальными интеграциями:
   - employees  -> Active Directory / CRM / CMDB
   - reasons    -> классификатор обращений
   - articles   -> база знаний (Confluence, Notion, внутренний портал)
   - initialQueue / initialHistory -> телефония (Asterisk/FreePBX, Mango, UIS) и ITSM
*/
window.DATA = (function () {
  const categories = [
    "VPN и доступ",
    "Почта",
    "1С",
    "Печать и оборудование",
    "Доступы и папки",
    "Учётные записи",
    "Рабочие станции",
    "Сеть и интернет",
    "Офисные приложения"
  ];

  const employees = [
    {
      id: "e1",
      name: "Иванова Мария Сергеевна",
      position: "Главный бухгалтер",
      company: "АО «Иркутскэнерго»",
      department: "Финансовый отдел",
      room: "312",
      phone: "+7 921 445-12-90",
      ext: "4213",
      email: "m.ivanova@irkutskenergo.ru",
      pc: "IRK-BUH-014",
      ip: "10.20.14.87",
      os: "Windows 11 Pro 23H2",
      vpn: "Подключён · 10.8.0.14",
      lastSeen: "Сегодня, 09:41",
      vip: true,
      tickets: [
        { date: "12.11.2026", topic: "Восстановление доступа к 1С: Бухгалтерия", status: "resolved", operator: "А. Соколова" },
        { date: "28.10.2026", topic: "Настройка сетевого принтера в каб. 312", status: "resolved", operator: "Д. Орлов" },
        { date: "05.10.2026", topic: "VPN: ошибка 809", status: "escalated", operator: "А. Соколова" }
      ]
    },
    {
      id: "e2",
      name: "Петров Алексей Николаевич",
      position: "Менеджер по продажам",
      company: "ОК «РУСАЛ»",
      department: "Отдел продаж",
      room: "204",
      phone: "+7 916 208-77-31",
      ext: "4310",
      email: "a.petrov@rusal.com",
      pc: "RUS-SALES-07",
      ip: "10.10.7.23",
      os: "Windows 10 Pro 22H2",
      vpn: "Не подключён",
      lastSeen: "Сегодня, 09:58",
      vip: false,
      tickets: [
        { date: "09.11.2026", topic: "Outlook: не синхронизируется почта", status: "resolved", operator: "А. Соколова" }
      ]
    },
    {
      id: "e3",
      name: "Смирнова Ольга Викторовна",
      position: "Специалист по кадрам",
      company: "ООО «ЭН+ Диджитал»",
      department: "Отдел кадров",
      room: "118",
      phone: "+7 903 551-04-18",
      ext: "4402",
      email: "o.smirnova@enplus.ru",
      pc: "ENP-HR-02",
      ip: "10.30.2.11",
      os: "Windows 11 Pro 24H2",
      vpn: "Не подключён",
      lastSeen: "Сегодня, 09:12",
      vip: false,
      tickets: [
        { date: "11.11.2026", topic: "1С: Зарплата — обновление форм", status: "resolved", operator: "М. Белова" },
        { date: "21.10.2026", topic: "Забыт пароль Windows", status: "resolved", operator: "А. Соколова" }
      ]
    },
    {
      id: "e4",
      name: "Кузнецов Дмитрий Андреевич",
      position: "Начальник склада",
      company: "Братский алюминиевый завод",
      department: "Склад №3",
      room: "Склад, пост 2",
      phone: "+7 911 320-66-05",
      ext: "4508",
      email: "d.kuznetsov@rusal.com",
      pc: "BRAZ-WH-11",
      ip: "10.40.11.5",
      os: "Windows 10 Pro 21H2",
      vpn: "Не подключён",
      lastSeen: "Сегодня, 08:47",
      vip: false,
      tickets: [
        { date: "07.11.2026", topic: "Принтер этикеток не печатает", status: "resolved", operator: "С. Гусев" }
      ]
    },
    {
      id: "e5",
      name: "Соколов Игорь Петрович",
      position: "Директор по развитию",
      company: "АО «ЕвроСибЭнерго»",
      department: "Дирекция",
      room: "501",
      phone: "+7 925 117-40-02",
      ext: "4001",
      email: "i.sokolov@eurosib.ru",
      pc: "ESE-DIR-01",
      ip: "10.50.1.9",
      os: "macOS 14.6 Sonoma",
      vpn: "Подключён · 10.8.0.31",
      lastSeen: "Сегодня, 09:55",
      vip: true,
      tickets: [
        { date: "13.11.2026", topic: "Нет доступа к папке «Отчётность»", status: "resolved", operator: "А. Соколова" }
      ]
    },
    {
      id: "e6",
      name: "Фёдорова Анна Игоревна",
      position: "Логист",
      company: "ООО «ЭН+ Логистика»",
      department: "Отдел логистики",
      room: "210",
      phone: "+7 921 778-33-44",
      ext: "4221",
      email: "a.fedorova@enplus.ru",
      pc: "ENL-LOG-08",
      ip: "10.20.8.31",
      os: "Windows 11 Pro 23H2",
      vpn: "Не подключён",
      lastSeen: "Сегодня, 09:33",
      vip: false,
      tickets: [
        { date: "30.10.2026", topic: "Excel: пропали надстройки", status: "resolved", operator: "А. Соколова" }
      ]
    },
    {
      id: "e7",
      name: "Морозов Виктор Сергеевич",
      position: "Бухгалтер",
      company: "Красноярская ГЭС",
      department: "Бухгалтерия",
      room: "115",
      phone: "+7 903 224-90-71",
      ext: "4415",
      email: "v.morozov@kges.ru",
      pc: "KGE-BUH-05",
      ip: "10.30.5.44",
      os: "Windows 10 Pro 22H2",
      vpn: "Не подключён",
      lastSeen: "Вчера, 17:20",
      vip: false,
      tickets: [
        { date: "05.11.2026", topic: "1С не запускается после обновления", status: "escalated", operator: "М. Белова" }
      ]
    },
    {
      id: "e8",
      name: "Волкова Екатерина Дмитриевна",
      position: "HR-менеджер",
      company: "ООО «ЭН+ Диджитал»",
      department: "Отдел кадров",
      room: "202",
      phone: "+7 916 640-21-07",
      ext: "4312",
      email: "e.volkova@enplus.ru",
      pc: "ENP-HR-03",
      ip: "10.10.3.12",
      os: "Windows 11 Pro 24H2",
      vpn: "Подключён · 10.8.0.22",
      lastSeen: "Сегодня, 09:50",
      vip: false,
      tickets: []
    },
    {
      id: "e9",
      name: "Зайцев Павел Олегович",
      position: "Инженер-технолог",
      company: "Иркутский алюминиевый завод",
      department: "Технологический отдел",
      room: "408",
      phone: "+7 911 902-15-63",
      ext: "4520",
      email: "p.zaytsev@rusal.com",
      pc: "IRKAZ-ENG-06",
      ip: "10.40.6.77",
      os: "Windows 10 Pro 22H2",
      vpn: "Не подключён",
      lastSeen: "Сегодня, 08:58",
      vip: false,
      tickets: [
        { date: "03.11.2026", topic: "Медленная работа CAD-станции", status: "resolved", operator: "С. Гусев" }
      ]
    },
    {
      id: "e10",
      name: "Лебедева Наталья Сергеевна",
      position: "Офис-менеджер",
      company: "Усть-Илимская ГЭС",
      department: "Административный отдел",
      room: "101",
      phone: "+7 925 330-08-24",
      ext: "4010",
      email: "n.lebedeva@enplus.ru",
      pc: "UIG-OFF-04",
      ip: "10.50.4.18",
      os: "Windows 11 Pro 23H2",
      vpn: "Не подключён",
      lastSeen: "Сегодня, 09:05",
      vip: false,
      tickets: []
    },
    {
      id: "e11",
      name: "Никитин Роман Валерьевич",
      position: "Кладовщик",
      company: "Новокузнецкий алюминиевый завод",
      department: "Склад №1",
      room: "Склад, пост 1",
      phone: "+7 921 115-77-92",
      ext: "4235",
      email: "r.nikitin@rusal.com",
      pc: "NKAZ-WH-02",
      ip: "10.20.2.66",
      os: "Windows 10 Pro 21H2",
      vpn: "Не подключён",
      lastSeen: "Сегодня, 08:40",
      vip: false,
      tickets: []
    },
    {
      id: "e12",
      name: "Григорьева Ирина Павловна",
      position: "Аналитик",
      company: "ЭН+ Гидро",
      department: "Аналитический отдел",
      room: "305",
      phone: "+7 916 411-63-50",
      ext: "4321",
      email: "i.grigorieva@enplus.ru",
      pc: "HYD-AN-09",
      ip: "10.10.9.40",
      os: "Windows 11 Pro 23H2",
      vpn: "Подключён · 10.8.0.45",
      lastSeen: "Сегодня, 09:47",
      vip: false,
      tickets: [
        { date: "10.11.2026", topic: "Не открывается сайт банка (сертификат)", status: "resolved", operator: "А. Соколова" }
      ]
    }
  ];

  /* Классификатор обращений: приоритет и категория для маршрутизации и подбора статей */
  const reasons = [
    { text: "Не подключается VPN — ошибка 809", category: "VPN и доступ", priority: "high" },
    { text: "Не приходит почта с внешних адресов", category: "Почта", priority: "normal" },
    { text: "1С не запускается: «Не найден файл лицензии»", category: "1С", priority: "high" },
    { text: "Не печатает сетевой принтер в кабинете", category: "Печать и оборудование", priority: "normal" },
    { text: "Нет доступа к сетевой папке «Отчётность»", category: "Доступы и папки", priority: "normal" },
    { text: "Забыл пароль от учётной записи Windows", category: "Учётные записи", priority: "high" },
    { text: "Компьютер сильно тормозит, всё виснет", category: "Рабочие станции", priority: "low" },
    { text: "Не открывается сайт банка, ошибка сертификата", category: "Сеть и интернет", priority: "normal" },
    { text: "В Excel пропали надстройки анализа данных", category: "Офисные приложения", priority: "low" },
    { text: "Outlook не синхронизирует почту", category: "Почта", priority: "normal" }
  ];

  const articles = [
    {
      id: "kb-vpn-809",
      title: "VPN: ошибка 809 при подключении",
      category: "VPN и доступ",
      tags: ["vpn", "809", "ikev2", "удалёнка"],
      keywords: "ошибка 809 vpn не подключается удалённый доступ брандмауэр udp 500 4500",
      updated: "12.11.2026",
      views: 148,
      summary: "Ошибка 809 чаще всего связана с блокировкой UDP-портов 500 и 4500 или с некорректным профилем подключения.",
      body: `
        <p>Ошибка <strong>809</strong> означает, что клиент не смог установить защищённый туннель. Пароль и логин при этом, как правило, ни при чём.</p>
        <h3>Быстрая диагностика (5 минут)</h3>
        <ol class="steps">
          <li>Попросите абонента полностью отключить VPN и подключить заново, а не «переподключать» существующую сессию.</li>
          <li>Проверьте, что обычный интернет работает: откройте любой сайт и выполните <code>ping 8.8.8.8</code>.</li>
          <li>Отключите сторонние VPN-клиенты и режим «Turbo» в антивирусе на время проверки.</li>
          <li>Перезапустите службу <code>IKE and AuthIP IPsec Keying Modules</code> (services.msc).</li>
          <li>Удалите старый профиль VPN и создайте его заново по статье «Настройка корпоративного VPN на Windows 11».</li>
        </ol>
        <div class="callout warn"><strong>Важно:</strong> ошибка 809 не связана с учётными данными. Не сбрасывайте пароль без отдельного запроса — это не решит проблему и заблокирует пользователя.</div>
        <h3>Если не помогло</h3>
        <p>Соберите: внешний IP абонента (например, через 2ip.ru), модель роутера, время последней успешной сессии VPN и передайте на Л2 «Сеть и VPN».</p>
        <div class="callout tip"><strong>Совет:</strong> если абонент на мобильном интернете, попросите переключиться на другую сеть или раздачу с телефона — часть операторов блокирует UDP.</div>
      `
    },
    {
      id: "kb-vpn-setup",
      title: "Настройка корпоративного VPN на Windows 11",
      category: "VPN и доступ",
      tags: ["vpn", "настройка", "windows 11", "ikev2"],
      keywords: "создать профиль vpn windows 11 адрес сервера ikev2 проверка подлинности",
      updated: "08.11.2026",
      views: 96,
      summary: "Создание профиля IKEv2 через «Параметры → Сеть и Интернет → VPN» с проверкой домена.",
      body: `
        <p>Используется профиль <strong>IKEv2</strong> с доменной проверкой подлинности.</p>
        <ol class="steps">
          <li>Откройте «Параметры» → «Сеть и Интернет» → «VPN» → «Добавить VPN».</li>
          <li>Поставщик: <em>Windows (встроенный)</em>. Имя: <em>Corp VPN</em>.</li>
          <li>Адрес сервера: <code>vpn.company.local</code>.</li>
          <li>Тип VPN: <em>IKEv2</em>. Тип входа: <em>Пользователь и пароль</em> (доменные учётные данные).</li>
          <li>Сохраните профиль и подключитесь. Логин указывайте в формате <code>DOMAIN\\username</code>.</li>
        </ol>
        <div class="callout tip"><strong>Совет:</strong> включите «Запомнить мои учётные данные», иначе после перезагрузки профиль снова запросит пароль.</div>
        <h3>Проверка</h3>
        <p>После подключения должен появиться адаптер <code>Corp VPN</code> с адресом <code>10.8.0.x</code>. Проверьте доступ к внутреннему порталу.</p>
      `
    },
    {
      id: "kb-mail-external",
      title: "Почта: не приходят письма с внешних адресов",
      category: "Почта",
      tags: ["почта", "exchange", "спам", "внешние адреса"],
      keywords: "не приходят письма внешние адреса exchange фильтр спама правила транспорта",
      updated: "10.11.2026",
      views: 121,
      summary: "Проверьте папку «Спам», правила перенаправления и журнал фильтрации Exchange.",
      body: `
        <p>Если внутренняя почта ходит, а внешняя — нет, проблема почти всегда в фильтрации или правилах ящика.</p>
        <ol class="steps">
          <li>Проверьте папку «Нежелательная почта» и карантин в Outlook (вкладка «Главная» → «Нежелательная почта» → «Параметры»).</li>
          <li>Откройте правила обработки писем: возможно, письма с внешних адресов перенаправляются в папку или удаляются.</li>
          <li>Убедитесь, что адрес отправлен правильно: попросите отправителя прислать скриншот ошибки доставки.</li>
          <li>Проверьте журнал фильтрации в Exchange Admin Center по адресу получателя за последний час.</li>
        </ol>
        <div class="callout warn"><strong>Обратите внимание:</strong> массовые рассылки и письма с бесплатных доменов могут блокироваться политикой. Это не сбой ящика.</div>
        <h3>Эскалация</h3>
        <p>Если в журнале есть блокировка транспорта — передайте на Л2 «Почта» с адресом отправителя и Message-ID.</p>
      `
    },
    {
      id: "kb-1c-license",
      title: "1С: «Не найден файл лицензии»",
      category: "1С",
      tags: ["1с", "лицензия", "ключ", "hsrm"],
      keywords: "1с не найден файл лицензии ключ защиты лицензия сервер лицензий",
      updated: "09.11.2026",
      views: 174,
      summary: "Проверьте доступность сервера лицензий, свободные лицензии и целостность файла ключа.",
      body: `
        <p>Сообщение появляется, когда клиент не видит лицензию: сервер недоступен, лицензия занята или файл ключа повреждён.</p>
        <ol class="steps">
          <li>Проверьте связь с сервером лицензий: <code>ping lic-1c.company.local</code> и доступность службы <code>1С:Предприятие 8.3 (x64)</code>.</li>
          <li>Уточните, у кого ещё сегодня была ошибка: возможно, закончились свободные лицензии.</li>
          <li>На рабочей станции проверьте наличие файла <code>1cv8.lic</code> в каталоге программы.</li>
          <li>Перезапустите клиент 1С и повторите вход.</li>
        </ol>
        <div class="callout warn"><strong>Не выполняйте</strong> повторную активацию и не удаляйте ключ защиты — это приведёт к блокировке лицензии.</div>
        <h3>Эскалация</h3>
        <p>Передайте на Л2 «1С»: имя базы, версию платформы, текст ошибки и количество активных пользователей.</p>
      `
    },
    {
      id: "kb-printer",
      title: "Сетевой принтер не печатает: диагностика за 5 минут",
      category: "Печать и оборудование",
      tags: ["принтер", "печать", "сеть", "очередь печати"],
      keywords: "принтер не печатает очередь печати сетевой hp драйвер порт",
      updated: "07.11.2026",
      views: 203,
      summary: "Проверка очереди печати, доступности принтера по IP и состояния службы диспетчера печати.",
      body: `
        <ol class="steps">
          <li>Откройте «Устройства и принтеры» и проверьте, нет ли зависших заданий. Очистите очередь.</li>
          <li>Проверьте связь с принтером: <code>ping 10.20.14.50</code> (адрес из карточки оборудования).</li>
          <li>Убедитесь, что принтер включён и на панели нет ошибки («Нет тонера», «Замятие»).</li>
          <li>Перезапустите службу <code>Диспетчер печати</code> (Print Spooler).</li>
          <li>Попробуйте тестовую страницу. Если печатает — проблема была в очереди.</li>
        </ol>
        <div class="callout tip"><strong>Совет:</strong> если не печатает только один компьютер, а с других всё работает — дело в драйвере или порту, а не в самом принтере.</div>
        <h3>Эскалация</h3>
        <p>Не помогает — передайте на Л2 «Оборудование»: модель, IP, кабинет, что уже проверили.</p>
      `
    },
    {
      id: "kb-share-access",
      title: "Нет доступа к сетевой папке: восстановление прав",
      category: "Доступы и папки",
      tags: ["доступ", "папка", "права", "ad", "группы"],
      keywords: "нет доступа сетевая папка права группа ad dfs отчётность",
      updated: "06.11.2026",
      views: 89,
      summary: "Диагностика прав NTFS и членства в группах Active Directory, проверка DFS-пути.",
      body: `
        <ol class="steps">
          <li>Уточните точный путь к папке (например, <code>\\\\fs01\\Отчётность</code>).</li>
          <li>Проверьте, воспроизводится ли проблема при входе с другого компьютера под этой же учётной записью.</li>
          <li>Посмотрите членство в группах доступа в AD: нужная группа должна быть в списке.</li>
          <li>Если группа добавлена только что — попросите пользователя выйти и войти в систему заново.</li>
          <li>Проверьте, что компьютер видит файловый сервер: <code>ping fs01</code>.</li>
        </ol>
        <div class="callout warn"><strong>Не выдавайте</strong> права напрямую на папку «Всем» — это нарушает политику доступа к персональным данным.</div>
        <h3>Эскалация</h3>
        <p>Передайте на Л2 «Доступы»: ФИО, логин, путь, название группы, скриншот ошибки.</p>
      `
    },
    {
      id: "kb-password-reset",
      title: "Сброс пароля учётной записи Windows",
      category: "Учётные записи",
      tags: ["пароль", "ad", "учётная запись", "сброс"],
      keywords: "забыл пароль сброс учётная запись windows ad домен",
      updated: "11.11.2026",
      views: 240,
      summary: "Порядок идентификации абонента и сброса пароля через AD с обязательной сменой при входе.",
      body: `
        <div class="callout warn"><strong>Обязательно:</strong> перед сбросом пароля идентифицируйте сотрудника — ФИО, должность, компания и внутренний номер должны совпадать с карточкой.</div>
        <ol class="steps">
          <li>Сверьте данные звонящего с карточкой сотрудника (ФИО, компания, должность, добавочный номер).</li>
          <li>Откройте оснастку Active Directory Users and Computers, найдите учётную запись.</li>
          <li>«Сбросить пароль» → задайте временный пароль, включите «Требовать смену пароля при следующем входе».</li>
          <li>Сообщите временный пароль абоненту и попросите сменить его при входе.</li>
          <li>Зафиксируйте факт сброса в тикете и истории обращений.</li>
        </ol>
        <div class="callout tip"><strong>Совет:</strong> не отправляйте пароль в почту или мессенджер — только голосом в рамках текущего звонка.</div>
      `
    },
    {
      id: "kb-slow-pc",
      title: "Компьютер работает медленно: базовая диагностика",
      category: "Рабочие станции",
      tags: ["производительность", "тормозит", "диагностика", "диск"],
      keywords: "компьютер тормозит медленно виснет диск память автозагрузка",
      updated: "04.11.2026",
      views: 67,
      summary: "Быстрый чек-лист: загрузка ЦП и диска, автозагрузка, свободное место, обновления.",
      body: `
        <ol class="steps">
          <li>Откройте «Диспетчер задач» → «Производительность»: посмотрите загрузку ЦП, памяти и диска.</li>
          <li>Вкладка «Автозагрузка»: отключите лишние приложения (кроме корпоративных агентов).</li>
          <li>Проверьте свободное место на системном диске — нужно не меньше 10%.</li>
          <li>Уточните, когда проблема началась: после обновления, установки программы или подключения оборудования.</li>
          <li>Перезагрузите компьютер и проверьте поведение в течение 10 минут.</li>
        </ol>
        <div class="callout warn"><strong>Не удаляйте</strong> корпоративные антивирусные и инвентаризационные агенты — это нарушит политику безопасности.</div>
        <h3>Эскалация</h3>
        <p>Если загрузка диска стабильно 100% — передайте на Л2 «Рабочие станции» с моделью ПК и скриншотом диспетчера задач.</p>
      `
    },
    {
      id: "kb-cert-bank",
      title: "Ошибка сертификата на сайте банка",
      category: "Сеть и интернет",
      tags: ["сертификат", "банк", "браузер", "tls"],
      keywords: "сертификат сайт банка ошибка tls браузер корневой сертификат",
      updated: "03.11.2026",
      views: 54,
      summary: "Установка корневого сертификата банка и проверка системной даты.",
      body: `
        <ol class="steps">
          <li>Проверьте системную дату и время — при сбое сертификат всегда «недействителен».</li>
          <li>Уточните, какой банк и какой браузер использует абонент.</li>
          <li>Установите корневой сертификат банка по инструкции с его сайта (сертификаты → «Доверенные корневые центры»).</li>
          <li>Полностью закройте и заново откройте браузер.</li>
          <li>Проверьте доступ на другом устройстве: если ошибка повторяется — проблема на стороне банка.</li>
        </ol>
        <div class="callout tip"><strong>Совет:</strong> для банковских сайтов используйте только рекомендованный банком браузер и не отключайте проверку сертификатов.</div>
      `
    },
    {
      id: "kb-outlook-cache",
      title: "Outlook: очистка кэша и пересоздание профиля",
      category: "Почта",
      tags: ["outlook", "кэш", "ost", "профиль", "синхронизация"],
      keywords: "outlook не синхронизирует почта кэш ost профиль пересоздать",
      updated: "02.11.2026",
      views: 78,
      summary: "Пересоздание профиля Outlook и очистка локального кэша .ost при рассинхронизации.",
      body: `
        <ol class="steps">
          <li>Закройте Outlook полностью (проверьте в диспетчере задач).</li>
          <li>Откройте «Панель управления» → «Почта» → «Показать профили».</li>
          <li>Создайте новый профиль и добавьте учётную запись; сделайте его профилем по умолчанию.</li>
          <li>Запустите Outlook и дождитесь первичной синхронизации (может занять до 15 минут).</li>
          <li>Убедитесь, что письма и календарь отображаются корректно.</li>
        </ol>
        <div class="callout warn"><strong>Важно:</strong> перед удалением старого профиля убедитесь, что в нём нет локальных PST-архивов, которые нужны пользователю.</div>
      `
    }
  ];

  const initialQueue = [
    {
      id: "c-1001", requestId: "REQ-1031",
      employeeId: "e1",
      phone: "+7 921 445-12-90",
      reason: "Не подключается VPN — ошибка 809",
      category: "VPN и доступ",
      priority: "high",
      channel: "телефон",
      waitingSince: Date.now() - 4 * 60 * 1000 - 12 * 1000,
      attempts: 2
    },
    {
      id: "c-1002",
      employeeId: null,
      phone: "+7 495 120-44-18",
      reason: "Входящий звонок",
      category: "Входящий",
      priority: "normal",
      channel: "телефон",
      unknown: true,
      workplaceMissing: true,
      waitingSince: Date.now() - 7 * 60 * 1000 - 40 * 1000,
      attempts: 1
    },
    {
      id: "c-1003", requestId: "REQ-1038",
      employeeId: "e3",
      phone: "+7 903 551-04-18",
      reason: "1С не запускается: «Не найден файл лицензии»",
      category: "1С",
      priority: "high",
      channel: "телефон",
      waitingSince: Date.now() - 11 * 60 * 1000 - 5 * 1000,
      attempts: 1
    },
    {
      id: "c-1004",
      employeeId: "e4",
      phone: "+7 911 320-66-05",
      reason: "Не печатает сетевой принтер в кабинете",
      category: "Печать и оборудование",
      priority: "low",
      channel: "телефон",
      workplaceMissing: true,
      waitingSince: Date.now() - 13 * 60 * 1000 - 30 * 1000,
      attempts: 1
    }
  ];

  function dayOffset(days, h, m) {
    const d = new Date();
    d.setDate(d.getDate() - days);
    d.setHours(h, m, 0, 0);
    return d.getTime();
  }

  const initialHistory = [
    { id: "h-901", employeeId: "e5", phone: "+7 925 117-40-02", reason: "Нет доступа к сетевой папке «Отчётность»", category: "Доступы и папки", result: "resolved", startedAt: dayOffset(1, 16, 42), duration: 9 * 60 + 18, operator: "А. Соколова", notes: "Добавил в группу доступа FS-Отчётность-RW, попросил перелогиниться. Доступ появился.", kbUsed: ["kb-share-access"] },
    { id: "h-902", employeeId: "e12", phone: "+7 916 411-63-50", reason: "Не открывается сайт банка, ошибка сертификата", category: "Сеть и интернет", result: "resolved", startedAt: dayOffset(1, 14, 10), duration: 6 * 60 + 5, operator: "А. Соколова", notes: "Сбилась системная дата. Синхронизировал время, сертификат стал валидным.", kbUsed: ["kb-cert-bank"] },
    { id: "h-903", requestId: "REQ-1038", employeeId: "e7", phone: "+7 903 224-90-71", reason: "1С не запускается: «Не найден файл лицензии»", category: "1С", result: "escalated", startedAt: dayOffset(1, 11, 25), duration: 12 * 60 + 40, operator: "М. Белова", notes: "Свободных лицензий нет, передано на Л2 «1С» для расширения пула.", kbUsed: ["kb-1c-license"] },
    { id: "h-904", employeeId: "e6", phone: "+7 921 778-33-44", reason: "В Excel пропали надстройки анализа данных", category: "Офисные приложения", result: "resolved", startedAt: dayOffset(2, 10, 5), duration: 7 * 60 + 30, operator: "А. Соколова", notes: "Включил надстройку «Пакет анализа» в параметрах Excel.", kbUsed: [] },
    { id: "h-905", employeeId: "e9", phone: "+7 911 902-15-63", reason: "Компьютер сильно тормозит, всё виснет", category: "Рабочие станции", result: "resolved", startedAt: dayOffset(2, 9, 15), duration: 15 * 60 + 12, operator: "С. Гусев", notes: "Из автозагрузки убраны лишние приложения, освобождено 14 ГБ на диске.", kbUsed: ["kb-slow-pc"] },
    { id: "h-906", employeeId: "e3", phone: "+7 903 551-04-18", reason: "Забыл пароль от учётной записи Windows", category: "Учётные записи", result: "resolved", startedAt: dayOffset(3, 15, 48), duration: 4 * 60 + 2, operator: "А. Соколова", notes: "Сбросила пароль после верификации по добавочному номеру и должности.", kbUsed: ["kb-password-reset"] },
    { id: "h-907", employeeId: "e2", phone: "+7 916 208-77-31", reason: "Outlook не синхронизирует почту", category: "Почта", result: "resolved", startedAt: dayOffset(3, 12, 33), duration: 11 * 60 + 21, operator: "А. Соколова", notes: "Пересоздан профиль Outlook, кэш очищен, синхронизация восстановлена.", kbUsed: ["kb-outlook-cache"] },
    { id: "h-908", employeeId: "e10", phone: "+7 925 330-08-24", reason: "Не печатает сетевой принтер в кабинете", category: "Печать и оборудование", result: "missed", startedAt: dayOffset(4, 17, 5), duration: 0, operator: "—", notes: "Абонент не дождался ответа, перезвонил позже.", kbUsed: [] }
  ];

  /* ---------------- 1С:ITILIUM ----------------
     Номера последних обращений и их статусы. В реальной интеграции
     приходят из 1С:ITILIUM, здесь формируются детерминированно. */
  let itiliumSeq = 24856978;

  function nextItiliumNumber() {
    return "SD0" + String(itiliumSeq++);
  }

  employees.forEach(function (emp) {
    emp.tickets = (emp.tickets || []).map(function (ticket) {
      return {
        number: nextItiliumNumber(),
        date: ticket.date,
        topic: ticket.topic,
        operator: ticket.operator,
        state: ticket.status === "escalated" || ticket.status === "missed" ? "open" : "closed"
      };
    });
  });

  initialHistory.forEach(function (record) {
    record.ticket = nextItiliumNumber();
    record.itiliumStatus = record.result === "resolved" ? "closed" : "open";
  });

  /* ---------------- Рабочие места (GLPI) ---------------- */
  const workplaces = employees.map(function (emp) {
    return {
      id: "wp-" + emp.id,
      pc: emp.pc,
      ip: emp.ip,
      os: emp.os,
      room: emp.room,
      company: emp.company,
      owner: emp.name
    };
  });

  workplaces.push(
    { id: "wp-free-1", pc: "IRK-ADM-021", ip: "10.20.21.14", os: "Windows 11 Pro 24H2", room: "312", company: "АО «Иркутскэнерго»", owner: "Свободное рабочее место" },
    { id: "wp-free-2", pc: "RUS-OFF-114", ip: "10.10.14.52", os: "Windows 11 Pro 23H2", room: "204", company: "ОК «РУСАЛ»", owner: "Свободное рабочее место" },
    { id: "wp-free-3", pc: "ENP-IT-009", ip: "10.30.9.9", os: "Windows 11 Pro 24H2", room: "118", company: "ООО «ЭН+ Диджитал»", owner: "Свободное рабочее место" },
    { id: "wp-free-4", pc: "HYD-OPS-017", ip: "10.10.17.31", os: "Windows 11 Pro 23H2", room: "305", company: "ЭН+ Гидро", owner: "Свободное рабочее место" }
  );

  /* ---------------- Операторы линии (для панели дежурного и руководителя) ---------------- */
  const nowTs = Date.now();

  const operators = [
    {
      id: "op1", name: "Анна Соколова", line: "1 линия", self: true,
      status: "online", statusSince: nowTs - 6 * 60 * 1000, statusReason: "",
      callsToday: 14, rating: 4.8, ratings: 32, current: null
    },
    {
      id: "op2", name: "Дмитрий Орлов", line: "2 линия · Сеть и VPN",
      status: "busy", statusSince: nowTs - 8 * 60 * 1000, statusReason: "",
      callsToday: 9, rating: 4.5, ratings: 21,
      current: { caller: "Иванова Мария Сергеевна", topic: "VPN — ошибка 809", direction: "incoming", startedAt: nowTs - 8 * 60 * 1000 }
    },
    {
      id: "op3", name: "Марина Белова", line: "2 линия · 1С",
      status: "busy", statusSince: nowTs - 3 * 60 * 1000, statusReason: "",
      callsToday: 11, rating: 4.7, ratings: 27,
      current: { caller: "Смирнова Ольга Викторовна", topic: "1С — файл лицензии", direction: "incoming", startedAt: nowTs - 3 * 60 * 1000 }
    },
    {
      id: "op4", name: "Сергей Гусев", line: "2 линия · Оборудование",
      status: "online", statusSince: nowTs - 2 * 60 * 1000, statusReason: "",
      callsToday: 7, rating: 4.2, ratings: 18, current: null
    },
    {
      id: "op5", name: "Ольга Ким", line: "2 линия · ИБ",
      status: "pause", statusSince: nowTs - 12 * 60 * 1000, statusReason: "Обед",
      callsToday: 6, rating: 4.9, ratings: 24, current: null
    },
    {
      id: "op6", name: "Павел Ермаков", line: "1 линия",
      status: "busy", statusSince: nowTs - 5 * 60 * 1000, statusReason: "",
      callsToday: 16, rating: 4.4, ratings: 30,
      current: { caller: "Петров Алексей Николаевич", topic: "Почта — внешние адреса", direction: "incoming", startedAt: nowTs - 5 * 60 * 1000 }
    },
    {
      id: "op7", name: "Елена Титова", line: "1 линия",
      status: "online", statusSince: nowTs - 1 * 60 * 1000, statusReason: "",
      callsToday: 12, rating: 4.6, ratings: 19, current: null
    },
    {
      id: "op8", name: "Игорь Савельев", line: "1 линия",
      status: "offline", statusSince: nowTs - 2 * 60 * 60 * 1000, statusReason: "Смена завершена",
      callsToday: 4, rating: 4.1, ratings: 11, current: null
    }
  ];

  /* ---------------- Аналитика для панели руководителя ----------------
     Детерминированная синтетика за 30 дней. */
  function seededRandom(seed) {
    return function () {
      seed |= 0;
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const rand = seededRandom(20261114);
  const analyticsDaily = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    d.setHours(0, 0, 0, 0);
    const weekend = d.getDay() === 0 || d.getDay() === 6;
    const incoming = (weekend ? 18 : 40) + Math.floor(rand() * 16);
    const outgoing = (weekend ? 7 : 14) + Math.floor(rand() * 11);
    analyticsDaily.push({
      date: d.getTime(),
      incoming: incoming,
      outgoing: outgoing,
      avgWaitSec: 24 + Math.floor(rand() * 32),
      avgTalkInSec: 235 + Math.floor(rand() * 150),
      avgTalkOutSec: 175 + Math.floor(rand() * 125),
      abandoned: Math.floor(rand() * 5),
      slaPct: 86 + Math.floor(rand() * 12)
    });
  }

  const analyticsHourly = [
    { label: "08", incoming: 3, outgoing: 1 },
    { label: "09", incoming: 6, outgoing: 2 },
    { label: "10", incoming: 8, outgoing: 3 },
    { label: "11", incoming: 7, outgoing: 4 },
    { label: "12", incoming: 4, outgoing: 2 },
    { label: "13", incoming: 5, outgoing: 3 },
    { label: "14", incoming: 7, outgoing: 2 },
    { label: "15", incoming: 6, outgoing: 3 },
    { label: "16", incoming: 4, outgoing: 2 },
    { label: "17", incoming: 2, outgoing: 1 }
  ];

  /* Обращения в работу: два вида заявок — обычные и инциденты.
     type разделяет списки в панели «Обращения» отдельными блоками:
     incident — подтверждённый сбой (что-то сломалось, не работает);
     regular — обычные заявки (доступы, сбросы, подключения, необработанные
     сообщения без зарегистрированного абонента). */
  const requests = [
    { id: "REQ-1036", type: "incident", title: "Не работает сканер в приёмной", description: "Сканирование невозможно, документы не оцифровываются. Просят временное устройство.", caller: "Секретариат, каб. 105", assignee: "Ольга Ким", state: "work", overdue: true, due: "просрочено на 2 ч 40 мин" },
    { id: "REQ-1040", type: "incident", title: "Не загружается 1С на рабочем ПК", description: "Ошибка подключения к серверу терминализации. Абонент VIP, повторное обращение.", caller: "Иванова М. С. (VIP)", assignee: "Дмитрий Волков", state: "work", overdue: true, due: "просрочено на 40 мин" },
    { id: "REQ-1041", type: "incident", title: "1С: не открывается база", description: "База «Зарплата и кадры» не открывается, ошибка блокировок.", caller: "Кузнецов Д. А.", assignee: "Павел Ермаков", state: "work", overdue: false, due: "SLA 4 ч · осталось 1 ч" },
    { id: "REQ-1029", type: "incident", title: "Пропал сетевой диск Z:", description: "Диск Z: (Отчётность) не подключается после обновления пароля.", caller: "Смирнова О. В.", assignee: "Павел Ермаков", state: "work", overdue: false, due: "SLA 8 ч · осталось 5 ч" },
    { id: "REQ-1031", type: "incident", title: "VPN не поднимается", description: "Клиент VPN выдаёт ошибку 809 на рабочем ПК.", caller: "Петров А. Н.", assignee: "Ольга Ким", state: "work", overdue: false, due: "SLA 4 ч · осталось 30 мин" },
    { id: "REQ-1038", type: "incident", title: "1С: не найден файл лицензии", description: "Свободных лицензий нет, передано на Л2 для расширения пула.", caller: "Бухгалтерия филиала", assignee: "Марина Белова", state: "work", overdue: false, due: "SLA 8 ч · осталось 4 ч" },
    { id: "REQ-1018", type: "regular", title: "Сброс пароля Wi-Fi", description: "Сбросил пароль после верификации по кадровой базе.", caller: "Отдел логистики", assignee: "Павел Ермаков", state: "done", overdue: false, due: "SLA 4 ч · выполнено" },
    { id: "REQ-1025", type: "regular", title: "Доступ к SharePoint", description: "Выданы права на сайт «Нормативы», доступ подтверждён.", caller: "Юридический отдел", assignee: "Марина Белова", state: "done", overdue: false, due: "SLA 8 ч · выполнено" },
    { id: "REQ-1043", type: "regular", title: "Гудки в телефоне, каб. 210", description: "Телефон снимает трубку, но гудки. Абонент не определился — звонок брошен.", caller: null, assignee: null, state: "new", overdue: false, due: "SLA 4 ч · осталось 2 ч" },
    { id: "REQ-1044", type: "regular", title: "Не печатает факс в бухгалтерии", description: "Факс не отправляет документы. Позвонили с городского, ФИО не назвали.", caller: null, assignee: null, state: "new", overdue: false, due: "SLA 8 ч · осталось 6 ч" },
    { id: "REQ-1045", type: "regular", title: "Не работает проектор в переговорной", description: "Проектор не включается. Сообщение оставлено на почте helpdesk, абонент не зарегистрирован.", caller: null, assignee: null, state: "new", overdue: false, due: "SLA 8 ч · осталось 7 ч" },
    { id: "REQ-1046", type: "regular", title: "Зависает курсор на ПК склада", description: "Курсор зависает каждые несколько минут. Заявка из чата, контакт не указан.", caller: null, assignee: null, state: "new", overdue: false, due: "SLA 8 ч · осталось 6 ч" }
  ];

  return {
    categories, employees, reasons, articles, initialQueue, initialHistory,
    workplaces, operators, analyticsDaily, analyticsHourly, requests
  };
})();
