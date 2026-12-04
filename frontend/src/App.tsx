import { Fragment, useEffect, useState } from "react";
import type { FormEvent } from "react";

type EventItem = {
  id: number;
  title: string;
  city: string;
  date: string | null;
  participants: string[];
};

const API = import.meta.env.VITE_API_URL || "http://localhost:3000";

const inputStyle =
  "bg-[#232428] border border-[#3d3f44] px-3 py-2.5 text-sm outline-none focus:border-[#a3bfaf]";

const buttonStyle =
  "bg-[#a3bfaf] text-[#18231c] hover:bg-[#bad0c3] px-4 py-2.5 text-sm font-medium cursor-pointer disabled:opacity-50";

function getToday() {
  const now = new Date();

  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");
}

function formatDate(date: string | null) {
  return date ? date.split("-").reverse().join(".") : "Не вказано";
}

async function request(path: string, options?: RequestInit) {
  const response = await fetch(`${API}${path}`, options);

  if (!response.ok) {
    throw new Error("Request failed");
  }

  return response.json();
}

function App() {
  const [events, setEvents] = useState<EventItem[]>([]);

  const [title, setTitle] = useState("");
  const [city, setCity] = useState("");
  const [date, setDate] = useState("");

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("date");

  const [expanded, setExpanded] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  const today = getToday();

  useEffect(() => {
    request("/api/events")
      .then(setEvents)
      .catch(() => {
        setError("Не вдалося підключитися до сервера");
      })
      .finally(() => setLoading(false));
  }, []);

  async function loadEvents() {
    const data = await request("/api/events");
    setEvents(data);
  }

  async function addEvent(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!title.trim() || !city.trim() || !date) return;

    setBusy(true);
    setError("");
    setSuccess("");

    try {
      await request("/api/events", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ title, city, date }),
      });

      setTitle("");
      setCity("");
      setDate("");

      await loadEvents();

      setSuccess("Захід успішно додано");
    } catch {
      setError("Не вдалося додати захід або оновити список");
    } finally {
      setBusy(false);
    }
  }

  async function addParticipant(e: FormEvent<HTMLFormElement>, id: number) {
    e.preventDefault();

    const form = e.currentTarget;

    const name = String(new FormData(form).get("name") || "").trim();

    if (!name) return;

    setBusy(true);
    setError("");
    setSuccess("");

    try {
      await request(`/api/events/${id}/participants`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name }),
      });

      form.reset();

      await loadEvents();

      setSuccess("Учасника зареєстровано");
    } catch {
      setError("Не вдалося зареєструвати учасника або оновити список");
    } finally {
      setBusy(false);
    }
  }

  const upcoming = events.filter(
    (event) => event.date && event.date >= today,
  ).length;

  const past = events.filter(
    (event) => event.date && event.date < today,
  ).length;

  const participants = events.reduce(
    (sum, event) => sum + event.participants.length,
    0,
  );

  const stats = [
    { label: "Усього заходів", value: events.length },
    { label: "Майбутні", value: upcoming },
    { label: "Минулі", value: past },
    { label: "Реєстрацій", value: participants },
  ];

  const filteredEvents = events
    .filter((event) => {
      const query = search.trim().toLowerCase();

      const searchableText = [event.title, event.city, ...event.participants]
        .join(" ")
        .toLowerCase();

      if (!searchableText.includes(query)) return false;

      if (filter === "upcoming") {
        return event.date && event.date >= today;
      }

      if (filter === "past") {
        return event.date && event.date < today;
      }

      if (filter === "undated") {
        return !event.date;
      }

      return true;
    })
    .sort((a, b) => {
      if (sort === "name") {
        return a.title.localeCompare(b.title);
      }

      if (sort === "participants") {
        return b.participants.length - a.participants.length;
      }

      return (a.date || "9999-12-31").localeCompare(b.date || "9999-12-31");
    });

  return (
    <div className="min-h-screen bg-[#18191c] text-[#dedfe3]">
      <header className="border-b border-[#34363b] py-6 text-center">
        <a href="/" className="text-xl font-semibold tracking-wider">
          EVENT MANAGER
        </a>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-10">
        <h1 className="text-3xl font-semibold tracking-tight mb-8">
          Управління заходами
        </h1>

        {/* Statistics */}

        <div className="grid grid-cols-2 md:grid-cols-4 border-y border-[#34363b] mb-10">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="px-5 py-6 border-l border-[#34363b]"
            >
              <p className="text-xs text-gray-400 mb-3">{stat.label}</p>

              <p className="text-3xl font-medium tabular-nums">{stat.value}</p>
            </div>
          ))}
        </div>

        {/* New event */}

        <section className="border border-[#34363b] p-5 mb-10">
          <h2 className="text-sm font-medium mb-4">Новий захід</h2>

          <form onSubmit={addEvent} className="flex flex-wrap gap-3">
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Назва заходу"
              className={`${inputStyle} flex-1 min-w-40`}
            />

            <input
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Місто"
              className={`${inputStyle} flex-1 min-w-32`}
            />

            <input
              required
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className={`${inputStyle} scheme-dark`}
            />

            <button disabled={busy || loading} className={buttonStyle}>
              + Додати захід
            </button>
          </form>
        </section>

        {error && <p className="text-red-400 text-sm mb-5">{error}</p>}

        {success && <p className="text-[#a3bfaf] text-sm mb-5">{success}</p>}

        {/* Events */}

        <h2 className="text-lg font-medium mb-5">Список заходів</h2>

        <div className="flex flex-wrap gap-3 mb-5">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Пошук за назвою, містом або учасником..."
            className={`${inputStyle} flex-1 min-w-52`}
          />

          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className={inputStyle}
          >
            <option value="all">Усі заходи</option>
            <option value="upcoming">Майбутні</option>
            <option value="past">Минулі</option>
          </select>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className={inputStyle}
          >
            <option value="date">За датою</option>
            <option value="name">За назвою</option>
            <option value="participants">За учасниками</option>
          </select>
        </div>

        {/* Events table */}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[650px] text-left">
            <thead className="bg-[#232428] text-xs text-gray-400">
              <tr>
                <th className="px-4 py-3 font-normal">Назва / місто</th>

                <th className="px-4 py-3 font-normal">Дата</th>

                <th className="px-4 py-3 font-normal">Учасники</th>

                <th className="px-4 py-3 font-normal">Статус</th>

                <th className="px-4 py-3 font-normal">Дії</th>
              </tr>
            </thead>

            <tbody>
              {filteredEvents.map((event) => {
                const isPast = event.date && event.date < today;

                const isExpanded = expanded === event.id;

                return (
                  <Fragment key={event.id}>
                    <tr className="border-b border-[#34363b] hover:bg-[#1f2024]">
                      <td className="px-4 py-5">
                        <p className="text-sm font-medium">{event.title}</p>

                        <p className="text-xs text-gray-500 mt-1">
                          {event.city}
                        </p>
                      </td>

                      <td className="px-4 py-5 text-sm text-gray-400">
                        {formatDate(event.date)}
                      </td>

                      <td className="px-4 py-5 text-sm tabular-nums">
                        {event.participants.length}
                      </td>

                      <td className="px-4 py-5">
                        <span
                          className={`text-xs ${
                            event.date && !isPast
                              ? "text-[#a3bfaf]"
                              : "text-gray-500"
                          }`}
                        >
                          {!event.date
                            ? "Без дати"
                            : isPast
                              ? "Минулий"
                              : event.date === today
                                ? "Сьогодні"
                                : "Майбутній"}
                        </span>
                      </td>

                      <td className="px-4 py-5">
                        <button
                          aria-expanded={isExpanded}
                          onClick={() =>
                            setExpanded(isExpanded ? null : event.id)
                          }
                          className="text-xs text-gray-400 hover:text-white cursor-pointer"
                        >
                          {isExpanded ? "Закрити −" : "Детальніше +"}
                        </button>
                      </td>
                    </tr>

                    {isExpanded && (
                      <tr className="bg-[#1f2024] border-b border-[#34363b]">
                        <td colSpan={5} className="px-5 py-6">
                          <h3 className="text-sm font-medium mb-4">
                            Зареєстровані учасники
                          </h3>

                          {event.participants.length === 0 ? (
                            <p className="text-xs text-gray-500 mb-4">
                              Учасників поки немає
                            </p>
                          ) : (
                            <div className="flex flex-wrap gap-2 mb-5">
                              {event.participants.map((name, index) => (
                                <span
                                  key={index}
                                  className="text-xs border border-[#3d3f44] px-3 py-2"
                                >
                                  {name}
                                </span>
                              ))}
                            </div>
                          )}

                          <form
                            onSubmit={(e) => addParticipant(e, event.id)}
                            className="flex flex-wrap gap-3 max-w-md"
                          >
                            <input
                              required
                              name="name"
                              placeholder="Ім'я учасника"
                              className={`${inputStyle} flex-1 min-w-32`}
                            />

                            <button disabled={busy} className={buttonStyle}>
                              Зареєструвати
                            </button>
                          </form>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>

        {filteredEvents.length === 0 && (
          <div className="text-center py-12 border-b border-[#34363b]">
            <p className="text-sm text-gray-400">
              {loading ? "Завантаження..." : "Заходів не знайдено"}
            </p>
          </div>
        )}

        <p className="mt-5 text-xs text-gray-500">
          Показано {filteredEvents.length} із {events.length} заходів
        </p>
      </main>
    </div>
  );
}

export default App;
