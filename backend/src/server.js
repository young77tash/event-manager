const http = require("http");
const { Pool } = require("pg");

const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

async function readBody(req) {
  let body = "";

  for await (const chunk of req) {
    body += chunk;
  }

  return JSON.parse(body);
}

const server = http.createServer(async (req, res) => {
  res.setHeader("Content-Type", "application/json; charset=utf-8");

  res.setHeader(
    "Access-Control-Allow-Origin",
    process.env.FRONTEND_ORIGIN || "http://localhost:5173",
  );

  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    return res.end();
  }

  try {
    if (req.method === "GET" && req.url === "/api/events") {
      const result = await pool.query(`
        SELECT
          e.id,
          e.title,
          e.city,
          TO_CHAR(e.event_date, 'YYYY-MM-DD') AS date,
          ARRAY(
            SELECT p.name
            FROM participants p
            WHERE p.event_id = e.id
            ORDER BY p.id
          ) AS participants
        FROM events e
        ORDER BY e.event_date NULLS LAST, e.id
      `);

      return res.end(JSON.stringify(result.rows));
    }

    if (req.method === "POST" && req.url === "/api/events") {
      const { title, city, date } = await readBody(req);

      if (!title?.trim() || !city?.trim() || !date) {
        res.statusCode = 400;
        return res.end(JSON.stringify({ message: "Invalid data" }));
      }

      const result = await pool.query(
        `INSERT INTO events (title, city, event_date)
         VALUES ($1, $2, $3)
         RETURNING id`,
        [title.trim(), city.trim(), date],
      );

      res.statusCode = 201;

      return res.end(
        JSON.stringify({
          id: result.rows[0].id,
        }),
      );
    }

    const match = req.url.match(/^\/api\/events\/(\d+)\/participants$/);

    if (req.method === "POST" && match) {
      const { name } = await readBody(req);

      if (!name?.trim()) {
        res.statusCode = 400;
        return res.end(JSON.stringify({ message: "Invalid name" }));
      }

      const result = await pool.query(
        `INSERT INTO participants (event_id, name)
         SELECT id, $2 FROM events WHERE id = $1
         RETURNING id`,
        [Number(match[1]), name.trim()],
      );

      if (result.rowCount === 0) {
        res.statusCode = 404;
        return res.end(JSON.stringify({ message: "Event not found" }));
      }

      res.statusCode = 201;

      return res.end(
        JSON.stringify({
          message: "Participant registered",
        }),
      );
    }

    res.statusCode = 404;
    res.end(JSON.stringify({ message: "Not found" }));
  } catch (error) {
    console.error(error.message);

    res.statusCode = 500;
    res.end(JSON.stringify({ message: "Server error" }));
  }
});

async function start() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS events (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      city TEXT NOT NULL,
      event_date DATE
    )
  `);

  await pool.query(`
    ALTER TABLE events
    ADD COLUMN IF NOT EXISTS event_date DATE
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS participants (
      id SERIAL PRIMARY KEY,
      event_id INTEGER REFERENCES events(id) ON DELETE CASCADE,
      name TEXT NOT NULL
    )
  `);

  server.listen(3000, "0.0.0.0", () => {
    console.log("Backend started on port 3000");
  });
}

start().catch((error) => {
  console.error(error);
  process.exit(1);
});
