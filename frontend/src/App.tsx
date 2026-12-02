import { useEffect, useState } from "react";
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
  "bg-[#2b2c30] border border-gray-600 px-3 py-2 text-sm outline-none";

const buttonStyle =
  "bg-[#3d6258] hover:bg-[#487568] px-4 py-2 text-sm cursor-pointer";

async function loadEvents(): Promise<EventItem[]> {
  const response = await fetch(`${API}/api/events`);

  if (!response.ok) throw new Error();

  return response.json();
}

function App() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [title, setTitle] = useState("");
  const [city, setCity] = useState("");
  const [date, setDate] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    loadEvents()
      .then(setEvents)
      .catch(() => setError("Помилка підключення до сервера"));
  }, []);

  async function addEvent(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    try {
      const response = await fetch(`${API}/api/events`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, city, date }),
      });

      if (!response.ok) throw new Error();

      setEvents(await loadEvents());
      setTitle("");
      setCity("");
      setDate("");
      setError("");
    } catch {
      setError("Не вдалося додати захід");
    }
  }

  async function addParticipant(e: FormEvent<HTMLFormElement>, id: number) {
    e.preventDefault();

    const form = e.currentTarget;
    const name = String(new FormData(form).get("name") || "");

    if (!name.trim()) return;

    try {
      const response = await fetch(`${API}/api/events/${id}/participants`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });

      if (!response.ok) throw new Error();

      setEvents(await loadEvents());
      form.reset();
      setError("");
    } catch {
      setError("Не вдалося зареєструвати учасника");
    }
  }

  return (
    <div className="min-h-screen bg-[#202124] text-gray-200">
      <div className="max-w-3xl mx-auto px-6 py-12">
        <h1 className="text-2xl font-semibold mb-2">EVENT MANAGER</h1>

        <p className="text-gray-400 text-sm mb-8">
          Управління заходами та учасниками
        </p>

        <form onSubmit={addEvent} className="flex flex-wrap gap-3 mb-8">
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Назва заходу"
            className={`${inputStyle} flex-1 min-w-32`}
          />

          <input
            required
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="Місто"
            className={`${inputStyle} flex-1 min-w-28`}
          />

          <input
            required
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className={inputStyle}
          />

          <button className={buttonStyle}>Додати</button>
        </form>

        {error && <p className="text-red-400 text-sm mb-4">{error}</p>}

        {events.length === 0 && (
          <p className="text-gray-500 text-sm">Заходів поки немає</p>
        )}

        {events.map((event) => (
          <div key={event.id} className="border-b border-gray-700 py-5">
            <h2 className="font-medium">{event.title}</h2>

            <p className="text-gray-400 text-sm mt-1">
              {event.city} · {event.date || "Дата не вказана"}
            </p>

            <p className="text-gray-400 text-sm mt-3 mb-3">
              Учасники: {event.participants.join(", ") || "Немає"}
            </p>

            <form
              onSubmit={(e) => addParticipant(e, event.id)}
              className="flex flex-wrap gap-3"
            >
              <input
                required
                name="name"
                placeholder="Ім'я учасника"
                className={inputStyle}
              />

              <button className={buttonStyle}>Зареєструвати</button>
            </form>
          </div>
        ))}
      </div>
    </div>
  );
}

export default App;
