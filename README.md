# Правительство Уральск Онлайн (RP-проект)

Портал для обучения, тестирования и управления правительством в RP-проекте "Уральск Онлайн".

## ⚠️ ВАЖНОЕ УВЕДОМЛЕНИЕ
Данный сайт не имеет отношения к реальному правительству и предназначен только для ролевой игры "Уральск Онлайн". Любое сходство с реальными лицами или событиями случайно.

---

## 🚀 Быстрый старт

### 1. Установка зависимостей
```bash
npm install
```

### 2. Настройка MongoDB Atlas (бесплатная БД)

1. Зарегистрируйтесь на [mongodb.com/cloud/atlas](https://www.mongodb.com/cloud/atlas)
2. Создайте **новый проект** → **Cluster** → выберите **Free Tier (M0)**
3. Нажмите **Create Cluster** (подождите ~7 минут)
4. Перейдите в **Database Access** → создайте пользователя с паролем
5. В **Network Access** добавьте `0.0.0.0/0` (разрешить всем IP)
6. Нажмите **Connect** → **Connect your application** → скопируйте строку подключения
7. Откройте файл `.env` и вставьте строку подключения:

```env
MONGO_URI=mongodb+srv://username:password@cluster.xxxxx.mongodb.net/uralpravo?retryWrites=true&w=majority
SESSION_SECRET=ural-online-gov-2026-change-me
PORT=3000
SEED_ADMIN_USER=admin
SEED_ADMIN_PASS=admin123
```

### 3. Запуск локально
```bash
node server.js
# Откроется http://localhost:3000
```

**При первом запуске** автоматически создаётся системный администратор
(логин/пароль из `SEED_ADMIN_USER` / `SEED_ADMIN_PASS`). Войдите и сразу смените пароль!

### 4. Создание первого sysadmin вручную
Если авто-создание не сработало, запустите:
```bash
node seed.js
```

---

## 🔧 Публикация на Railway.app (бесплатный хостинг)

### Вариант 1: Через GitHub

1. Создайте репозиторий на GitHub
2. Залейте файлы проекта
3. Зайдите на [railway.app](https://railway.app) → New Project → Deploy from GitHub
4. Добавьте переменные окружения:
   - `MONGO_URI` = ваша строка из MongoDB Atlas
   - `SESSION_SECRET` = случайный секрет
5. Railway автоматически определит `start` скрипт из `package.json`

### Вариант 2: Через CLI

```bash
npm install -g @railway/cli
railway login
railway init
railway up
```

---

## 📁 Структура проекта

```
├── config/db.js              # Подключение к MongoDB
├── middleware/auth.js        # Проверка прав по ролям
├── models/                   # Модели данных
│   ├── User.js               # Пользователи + ROLES
│   ├── News.js               # Новости
│   ├── Vote.js               # Голосования
│   ├── Meeting.js            # Собрания
│   ├── Test.js               # Тесты и вопросы
│   ├── Report.js             # Отчёты с файлами
│   └── Notification.js       # Уведомления
├── routes/                   # Маршруты Express
│   ├── auth.js               # /auth/login, /auth/register
│   ├── dashboard.js          # Личный кабинет
│   ├── admin.js              # Админ-панель
│   ├── news.js               # /news
│   ├── votes.js              # /votes
│   ├── meetings.js           # /meetings
│   ├── tests.js              # /tests
│   └── reports.js            # /reports
├── views/                    # EJS шаблоны
│   ├── partials/             # header, footer, error
│   ├── auth/                 # login, register, pending
│   ├── dashboard/            # index, profile
│   ├── admin/                # users, roles, settings
│   ├── news/                 # list, view, form
│   ├── votes/                # list, form, results
│   ├── meetings/             # list, form
│   ├── tests/                # list, create, take
│   └── reports/              # list, create, view
├── public/css/style.css      # Неоновый дизайн
├── uploads/                  # Файлы отчётов
├── .env                      # Переменные окружения
├── server.js                 # Главный файл
└── package.json
```

---

## 👑 Система ролей (иерархия)

| Роль | Уровень | Кто выдаёт | Цвет | Иконка |
|------|---------|-----------|------|--------|
| Системный администратор | 0 | sysadmin | Маджента | 🛡️ |
| Главная администрация | 1 | sysadmin | Розовый | ⭐ |
| Старшая администрация | 2 | sysadmin/main_admin | Фиолетовый | 👑 |
| Администрация | 3 | sysadmin | Синий | 🏛️ |
| Губернатор | 4 | sysadmin/main_admin | Cyan | 🏢 |
| Первый вице-губернатор | 5 | governor+ | Light blue | 🌟 |
| Вице-губернатор | 6 | governor+ | Blue | 💫 |
| Руководитель аппарата | 7 | governor+ | Dark blue | 📋 |
| Министры | 9 | вицы/governor+ | Зелёные | Разные |
| Заместители министров | 10 | министры+ | Светло-зелёные | Разные |
| Сотрудник аппарата | 11 | head_apparatus+ | Жёлтый | 📝 |
| Пресс-секретарь | 12 | governor+ | Оранжевый | 📰 |

**Чем меньше уровень, тем выше власть.**

---

## 🎨 Фоны для разделов

В папке `images/` уже есть готовые фоны:
- `01_novosti.jpg` — фон для раздела новостей
- `02_ekzameny.jpg` — фон для экзаменов
- `03_zadachi.jpg` — фон для заданий
- `04_plany.jpg` — фон для планов
- `05_sobraniya.jpg` — фон для собраний
- `06_zayavleniya.jpg` — фон для заявлений
- `07_reglament.jpg` — фон для регламента
- `08_min_yust.jpg` — мин юстиции
- `09_min_vd.jpg` — мин внутренних дел
- `10_min_oborony.jpg` — минобороны
- `11_min_kultury.jpg` — мин культуры

Чтобы добавить фоны в CSS:
```css
body.page-news { background-image: url('/images/01_novosti.jpg'); }
body.page-tests { background-image: url('/images/02_ekzameny.jpg'); }
/* ... */
```

Или передавайте класс страницы в `<body class="page-<%= pageName %>">`.

---

## 📦 Зависимости

- express — веб-фреймворк
- mongoose — MongoDB ORM
- passport + passport-local — аутентификация
- bcryptjs — хеширование паролей
- multer — загрузка файлов
- ejs — шаблоны
- node-cron — автоматическая проверка отчётов
- dotenv — переменные окружения

---

## 🔐 Безопасность

- Пароли хешируются bcrypt (10 раундов)
- Роли проверяются на каждом запросе через middleware
- Сессии подписаны секретным ключом
- Rails-style protection (method-override для DELETE/PATCH)
- Загрузка файлов ограничена до 50MB

---

## 🛠️ Возможные проблемы

| Проблема | Решение |
|----------|---------|
| Не подключается к MongoDB | Проверьте `.env`, что Cluster активен |
| Порт занят | Измените `PORT` в `.env` |
| Пустые стили | Проверьте путь к `public/css` |
| Нет кнопки админа | Убедитесь, что у вас уровень ≤ 7 |
| Загрузка файлов падает | Убедитесь, что папка `uploads/` существует |
