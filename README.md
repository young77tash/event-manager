# EVENT MANAGER

Вебзастосунок для управління заходами, їхнім розкладом та реєстрацією учасників.

## Використані технології

- React + TypeScript + Vite
- Tailwind CSS
- Node.js
- PostgreSQL 17
- Docker Compose

## Функціональність

- Додавання заходів.
- Перегляд списку заходів.
- Збереження дати та місця проведення.
- Реєстрація учасників.
- Перегляд зареєстрованих учасників.

## Архітектура застосунку

```mermaid
flowchart TD
    Browser["Browser"]
    Frontend["React :5173"]
    Backend["Node.js :3000"]
    Database["PostgreSQL :5432"]
    Volume[("database-data")]

    Browser --> Frontend
    Browser --> Backend
    Backend --> Database
    Database --> Volume
```

Застосунок складається з трьох сервісів:

- frontend — інтерфейс користувача на React.
- backend — Node.js API для роботи із заходами та учасниками.
- database — PostgreSQL для постійного зберігання даних.

Усі контейнери підключені до мережі app-network з драйвером bridge.

Frontend виконується у браузері користувача, тому звертається до backend через localhost:3000. Backend підключається до PostgreSQL через DNS-ім'я database.

Для зберігання бази даних використовується іменований Volume database-data.

## Структура Compose-файлу

- services — опис сервісів застосунку.
- build — збірка frontend та backend.
- image — готовий образ PostgreSQL 17.
- ports — публікація портів.
- volumes — постійне зберігання даних.
- networks — мережева взаємодія.
- environment — змінні середовища.
- depends_on — залежності між сервісами.
- healthcheck — перевірка готовності PostgreSQL.

## Налаштування

Створити файл .env на основі .env.example:

```powershell
Copy-Item .env.example .env
```

## Запуск застосунку

```bash
docker compose up -d --build
```

Frontend: http://localhost:5173

Backend: http://localhost:3000/api/events

## Перевірка контейнерів

```bash
docker compose ps
docker compose logs backend
docker network ls
docker volume ls
```

## Перевірка бази даних

```bash
docker compose exec database psql -U event_user -d event_db
```

```sql
SELECT * FROM events;
SELECT * FROM participants;
```

## Зупинка та повторний запуск

```bash
docker compose stop
docker compose start
```

## Перебудова окремого сервісу

```bash
docker compose build frontend
docker compose up -d --no-deps frontend
```

## Видалення контейнерів

```bash
docker compose down
```

Іменований Volume залишається доступним після видалення контейнерів.

## Результати експериментів

| Експеримент                                 | Очікуваний результат                     |
| ------------------------------------------- | ---------------------------------------- |
| Запуск через Compose                        | Створено три контейнери                  |
| Перезапуск контейнерів                      | Дані зберігаються                        |
| Видалення та повторне створення контейнерів | Дані зберігаються                        |
| Перебудова frontend                         | Інші сервіси не перебудовуються          |
| Зміна порту                                 | Застосунок доступний на новому порту     |
| Видалення frontend із конфігурації          | Backend і database продовжують працювати |
| Неправильна конфігурація                    | Compose повідомляє про помилку           |
| Видалення тестового Volume                  | Тестові дані втрачаються                 |

## Порівняння команд

| Команда                | Контейнери | Мережа    | Volume    |
| ---------------------- | ---------- | --------- | --------- |
| docker compose stop    | Зупинено   | Збережено | Збережено |
| docker compose down    | Видалено   | Видалено  | Збережено |
| docker compose down -v | Видалено   | Видалено  | Видалено  |

Експеримент з видаленням Volume проведено на окремому тестовому Compose-проєкті, щоб не втратити основні дані.

## Висновок

Під час виконання роботи було розроблено багатоконтейнерний вебзастосунок та досліджено можливості Docker Compose. Налаштовано мережеву взаємодію між сервісами та постійне зберігання даних PostgreSQL. Також досліджено перебудову окремих сервісів, зміну портів, перевірку конфігурації та життєвий цикл контейнерів і томів.
