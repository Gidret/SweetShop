# SweetShop 3D

Авторская кондитерская с интерактивной 3D-витриной на **Three.js**, многостраничным фронтендом на **Vite + Vanilla ES Modules** и REST API бэкендом на **Go (Gin + GORM + MySQL)**.

---

## Возможности

- **Интерактивная 3D-витрина:** процедурный 3D-торт с переключением палитр глазури и поддержкой загрузки пользовательских моделей `.glb` / `.gltf`.
- **Каталог и фильтрация:** категории десертов, поиск, сортировка по цене/новизне, фильтры по скидкам, весу и наличию 3D-модели, детальная карточка товара с галереей, КБЖУ и составом.
- **Избранное:** персональный список избранных десертов для авторизованных пользователей с синхронизацией счётчиков между страницами и вкладками.
- **Корзина и заказы:** добавление товаров, оформление заказа в рамках транзакции БД, история покупок с фильтрацией по дате.
- **Ролевая модель (`user`, `seller`, `admin`):**
  - `user` — покупки, корзина, избранное, личный кабинет.
  - `seller` — публикация и удаление собственных десертов, загрузка 3D-моделей `.glb`/`.gltf`.
  - `admin` — управление товарами, пользователями/ролями и просмотр всех заказов магазина.

---

## Стек технологий

- **Backend:** Go `1.27`, [Gin](https://github.com/gin-gonic/gin), [GORM](https://gorm.io/) + MySQL driver, `golang-jwt/jwt/v5`, `golang.org/x/crypto/bcrypt`, `gin-contrib/cors`.
- **Frontend:** Vanilla JavaScript (ES Modules), HTML5, CSS3, [Vite 8](https://vite.dev/), [Three.js](https://threejs.org/), Nginx.
- **Database:** MySQL 8.0.
- **Deploy:** Docker & Docker Compose.

---

## Структура проекта

```text
sweetshop/
├── cmd/
│   └── server/
│       └── main.go                   # Точка входа, HTTP-сервер с таймаутами
├── internal/
│   ├── config/                       # Загрузка .env и валидация конфигурации
│   ├── database/                     # Подключение к MySQL, пул, автомиграции и сидинг
│   ├── dto/                          # Request/Response DTO
│   ├── handlers/                     # HTTP-обработчики (auth, products, cart, profile, admin)
│   ├── middleware/                   # Auth (HttpOnly JWT), Double-Submit CSRF, CORS, RateLimit, Security Headers
│   ├── models/                       # GORM-модели
│   ├── router/                       # Маршрутизация и безопасная раздача /uploads
│   └── utils/                        # Контекст и валидаторы входных данных / 3D-файлов
├── frontend/
│   ├── *.html                        # Многостраничные HTML-точки входа (index, catalog, category, product, favorites, auth, profile)
│   ├── vite.config.js                # Конфигурация Vite MPA, прокси на :8080, code splitting Three.js
│   ├── package.json
│   ├── tests/                        # Юнит-тесты утилит
│   └── src/
│       ├── components/               # Переиспользуемые UI-компоненты и 3D-сцена
│       ├── config/                   # Константы и палитры
│       ├── data/                     # Fallback-данные витрины
│       ├── pages/                    # Модули инициализации страниц
│       ├── services/                 # API-клиент и сервисы авторизации/корзины/товаров/избранного
│       ├── styles/                   # Таблица стилей дизайн-системы
│       └── utils/                    # Санитизация (XSS) и форматирование
├── uploads/                          # Директория загруженных .glb/.gltf моделей
├── Dockerfile                        # Multi-stage сборка Go-бэкенда
├── Dockerfile.frontend               # Сборка Vite-фронтенда и раздача через Nginx
├── docker-compose.yml                # Оркестрация контейнеров (MySQL + Go + Nginx)
├── nginx.conf                        # Конфигурация Nginx и проксирование /api и /uploads
├── .env.example                      # Шаблон переменных окружения
├── .dockerignore
├── .gitignore
├── go.mod
└── go.sum
```

---

## Запуск через Docker (Рекомендуемый способ)

Для запуска не нужно устанавливать Go, Node.js или MySQL локально — достаточно **Docker** и **Docker Compose**.

### 1. Клонируйте репозиторий

```bash
git clone https://github.com/Gidret/SweetShop.git
cd sweetshop
```

### 2. Настройте переменные окружения

Скопируйте `.env.example` в `.env`:

```bash
cp .env.example .env
```

Откройте `.env` и укажите настройки для Docker-сети (хост базы данных должен быть `db`, а в `CORS_ORIGINS` должен быть разрешён `http://localhost:8080`):

```env
APP_ENV=development
COOKIE_SECURE=false
PORT=8080
JWT_SECRET=замените_на_случайную_строку_длиной_от_32_символов
DB_DSN=sweet_user:sweet_password@tcp(db:3306)/sweetshop_db?charset=utf8mb4&parseTime=True&loc=Local
ADMIN_PASSWORD=StrongAdminPass!2026
CORS_ORIGINS=http://localhost:8080
UPLOAD_DIR=uploads
```

> Сгенерировать надёжный `JWT_SECRET` можно командой: `openssl rand -hex 32`.

### 3. Соберите и запустите контейнеры

```bash
docker compose up -d --build
```

Docker автоматически поднимет базу данных MySQL 8.0, соберёт Go-бэкенд и Vite-фронтенд, настроит Nginx и выполнит автомиграции с начальным наполнением товаров и аккаунтом администратора (`login: YaRcOO`, `email: admin@sweet.ru`).

После запуска проект будет доступен в браузере по адресу: **`http://localhost:8080`**

### Управление контейнерами

- **Просмотр логов:** `docker compose logs -f`
- **Остановка проекта:** `docker compose down`
- **Полная очистка (включая том с БД):** `docker compose down -v`
- **Пересборка после изменений в коде:** `docker compose up -d --build`

---

## Локальный запуск (без Docker)

### Требования

- **Go** `1.27+`
- **Node.js** `20+` и **npm**
- **MySQL** `8.0+`

### 1. Настройка базы данных

Создайте базу данных и пользователя в MySQL:

```sql
CREATE DATABASE sweetshop_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'sweet_user'@'localhost' IDENTIFIED BY 'sweet_password';
GRANT ALL PRIVILEGES ON sweetshop_db.* TO 'sweet_user'@'localhost';
FLUSH PRIVILEGES;
```

### 2. Настройка `.env`

```bash
cp .env.example .env
```

| Переменная | Назначение | Пример |
|---|---|---|
| `APP_ENV` | Режим работы (`development` / `production`) | `development` |
| `COOKIE_SECURE` | Флаг `Secure` для cookie (`true` для HTTPS) | `false` |
| `PORT` | Порт Go-сервера | `8080` |
| `JWT_SECRET` | Секрет подписи JWT (в production минимум 32 символа) | `<64 hex chars>` |
| `DB_DSN` | Строка подключения MySQL | `sweet_user:sweet_password@tcp(127.0.0.1:3306)/sweetshop_db?charset=utf8mb4&parseTime=True&loc=Local` |
| `ADMIN_PASSWORD` | Пароль первичного админа (минимум 8 символов) | `StrongAdminPass!2026` |
| `CORS_ORIGINS` | Разрешённые origin через запятую | `http://localhost:5173,http://localhost:8080` |
| `UPLOAD_DIR` | Папка для сохранения 3D-моделей | `uploads` |

### 3. Запуск Backend (Go)

```bash
go run ./cmd/server
```

Сервер запустится на `http://localhost:8080`.

### 4. Запуск Frontend (Vite)

В отдельном терминале:

```bash
cd frontend
npm install
npm run dev
```

Фронтенд откроется на `http://localhost:5173` (запросы `/api` и `/uploads` проксируются на `:8080`).

---

## Тестирование

### Backend

```bash
go vet ./...
go test -v ./...
```

### Frontend

```bash
cd frontend
npm test
```

---

## Основные API-маршруты

- **Авторизация и сессия:**
  - `GET /api/csrf-token` — выдача/получение CSRF cookie
  - `GET /api/auth/session` — текущая сессия пользователя
  - `POST /api/register` — регистрация (`user` / `seller`)
  - `POST /api/login` — вход (устанавливает `HttpOnly` JWT cookie + `csrf_token`)
  - `POST /api/logout` — выход и очистка cookie
- **Каталог и 3D-модели:**
  - `GET /api/products` — список товаров (фильтры: `category`, `search`, `discount`)
  - `GET /api/products/:id` — карточка товара
  - `POST /api/products` — создание товара (`seller`, `admin`)
  - `DELETE /api/products/:id` — удаление товара (продавец может удалять только свои товары)
  - `POST /api/upload` — загрузка `.glb`/`.gltf` модели до 50 МБ (`seller`, `admin`)
- **Корзина, покупки и профиль:**
  - `GET /api/cart`, `POST /api/cart`, `DELETE /api/cart/:id`
  - `POST /api/checkout` — транзакционное оформление заказа
  - `GET /api/purchases` — история покупок пользователя
  - `GET /api/profile`, `PUT /api/profile`
- **Админ-панель (`admin`):**
  - `GET /api/admin/users`, `PUT /api/admin/users/:id/role`, `DELETE /api/admin/users/:id`
  - `GET /api/admin/purchases`

---

## Безопасность

- JWT-токены хранятся в **`HttpOnly`, `SameSite=Lax`** cookie (не в `localStorage`), алгоритм ограничен `HS256`, а роль и существование пользователя сверяются с БД.
- **Double-Submit Cookie CSRF** (`csrf_token` + `X-CSRF-Token`) для всех изменяющих cookie-запросов.
- **Rate Limiting** на `/api/login`, `/api/register` и `/api/upload`.
- Валидация бинарного заголовка `glTF` (для `.glb`) и JSON-структуры (для `.gltf`) при загрузке, строгий MIME при раздаче `/uploads`.
- Экранирование HTML (`escapeHtml`), проверка URL-схем (`http:`, `https:`, `/...`) на фронтенде и бэкенде.
- Заголовки безопасности: строгий `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`, `Strict-Transport-Security` (для HTTPS/production).
