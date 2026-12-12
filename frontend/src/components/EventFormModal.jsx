import { useState } from "react";
import { X } from "lucide-react";
import { toDateTimeLocalValue } from "../utils/format";

const CATEGORIES = ["concert", "conference", "sports", "theatre"];

export function EventFormModal({ initialEvent, onClose, onSave }) {
  const isEditing = Boolean(initialEvent);

  const [form, setForm] = useState(() => ({
    event_code: initialEvent?.event_code || "",
    name: initialEvent?.name || "",
    venue: initialEvent?.venue || "",
    category: initialEvent?.category || "concert",
    date_time: initialEvent?.date_time
      ? toDateTimeLocalValue(initialEvent.date_time)
      : "",
    ticket_price: initialEvent?.ticket_price ?? "50.00",
    seats_available: initialEvent?.seats_available ?? 100,
    description: initialEvent?.description || "",
  }));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (key) => (e) => {
    setForm((prev) => ({ ...prev, [key]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const payload = {
        event_code: form.event_code.trim(),
        name: form.name.trim(),
        venue: form.venue.trim(),
        category: form.category,
        date_time: new Date(form.date_time).toISOString(),
        ticket_price: Number(form.ticket_price),
        seats_available: Number.parseInt(form.seats_available, 10),
        description: form.description.trim() || null,
      };
      await onSave(payload, initialEvent?.id);
    } catch (err) {
      setError(err.message || "Could not save event.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-form-title"
    >
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-ink/10 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-ink/10 bg-paper px-6 py-4">
          <h2 id="event-form-title" className="font-serif text-2xl text-ink">
            {isEditing ? "Edit Event Details" : "Create New Event"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close event form"
            className="rounded-lg p-1 text-ink/50 hover:bg-ink/5 hover:text-ink"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-medium text-rose-800">
              {error}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="evt-code" className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink/70">
                Event Code
              </label>
              <input
                id="evt-code"
                type="text"
                required
                value={form.event_code}
                onChange={handleChange("event_code")}
                placeholder="STG-CON-777"
                className="w-full rounded-xl border border-ink/15 bg-paper/50 px-3.5 py-2.5 font-mono text-sm uppercase outline-none focus:border-vermilion-500 focus:bg-white"
              />
            </div>

            <div>
              <label htmlFor="evt-category" className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink/70">
                Category
              </label>
              <select
                id="evt-category"
                value={form.category}
                onChange={handleChange("category")}
                className="w-full rounded-xl border border-ink/15 bg-paper/50 px-3.5 py-2.5 text-sm capitalize outline-none focus:border-vermilion-500 focus:bg-white"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="evt-name" className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink/70">
              Event Name
            </label>
            <input
              id="evt-name"
              type="text"
              required
              value={form.name}
              onChange={handleChange("name")}
              placeholder="Electric Horizons Festival"
              className="w-full rounded-xl border border-ink/15 bg-paper/50 px-3.5 py-2.5 text-sm outline-none focus:border-vermilion-500 focus:bg-white"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="evt-venue" className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink/70">
                Venue
              </label>
              <input
                id="evt-venue"
                type="text"
                required
                value={form.venue}
                onChange={handleChange("venue")}
                placeholder="Grand Symphony Hall"
                className="w-full rounded-xl border border-ink/15 bg-paper/50 px-3.5 py-2.5 text-sm outline-none focus:border-vermilion-500 focus:bg-white"
              />
            </div>

            <div>
              <label htmlFor="evt-datetime" className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink/70">
                Date & Time
              </label>
              <input
                id="evt-datetime"
                type="datetime-local"
                required
                value={form.date_time}
                onChange={handleChange("date_time")}
                className="w-full rounded-xl border border-ink/15 bg-paper/50 px-3.5 py-2.5 text-sm outline-none focus:border-vermilion-500 focus:bg-white"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="evt-price" className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink/70">
                Ticket Price ($)
              </label>
              <input
                id="evt-price"
                type="number"
                required
                min="0"
                step="0.01"
                value={form.ticket_price}
                onChange={handleChange("ticket_price")}
                className="w-full rounded-xl border border-ink/15 bg-paper/50 px-3.5 py-2.5 font-mono text-sm outline-none focus:border-vermilion-500 focus:bg-white"
              />
            </div>

            <div>
              <label htmlFor="evt-seats" className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink/70">
                Seats Available
              </label>
              <input
                id="evt-seats"
                type="number"
                required
                min="0"
                step="1"
                value={form.seats_available}
                onChange={handleChange("seats_available")}
                className="w-full rounded-xl border border-ink/15 bg-paper/50 px-3.5 py-2.5 font-mono text-sm outline-none focus:border-vermilion-500 focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label htmlFor="evt-desc" className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink/70">
              Description (Optional)
            </label>
            <textarea
              id="evt-desc"
              rows={3}
              value={form.description}
              onChange={handleChange("description")}
              placeholder="Highlights, doors-open time, or seating notes..."
              className="w-full rounded-xl border border-ink/15 bg-paper/50 px-3.5 py-2.5 text-sm outline-none focus:border-vermilion-500 focus:bg-white"
            />
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-ink/15 py-2.5 text-sm font-semibold text-ink hover:bg-paper"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 rounded-xl bg-vermilion-500 py-2.5 text-sm font-bold text-white hover:bg-vermilion-600 disabled:opacity-60"
            >
              {submitting ? "Saving..." : isEditing ? "Save Changes" : "Publish Event"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
