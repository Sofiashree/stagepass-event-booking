import { useState } from "react";
import { PlusCircle, X } from "lucide-react";

export function AddSeatsModal({ event, onClose, onConfirm }) {
  const [seats, setSeats] = useState(25);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (!event) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    const parsed = Number(seats);
    if (!Number.isInteger(parsed) || parsed < 1) {
      setError("Please enter a whole number of at least 1 seat.");
      return;
    }

    setSubmitting(true);
    try {
      await onConfirm(event.id, parsed);
    } catch (err) {
      setError(err.message || "Failed to add seats.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-seats-title"
    >
      <div className="w-full max-w-sm rounded-2xl border border-ink/10 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-ink/10 bg-paper px-6 py-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-vermilion-600">
              {event.event_code}
            </p>
            <h2 id="add-seats-title" className="font-serif text-2xl text-ink">
              Add Seat Inventory
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close add seats modal"
            className="rounded-lg p-1 text-ink/50 hover:bg-ink/5 hover:text-ink"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <p className="text-sm text-ink/70">
            Current seats available for <strong>{event.name}</strong>:{" "}
            <span className="font-mono font-bold text-ink">{event.seats_available}</span>
          </p>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-sm text-rose-800">
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="seats-to-add"
              className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-ink/70"
            >
              Seats to Add
            </label>
            <input
              id="seats-to-add"
              type="number"
              min={1}
              step={1}
              required
              value={seats}
              onChange={(e) => setSeats(e.target.value)}
              className="w-full rounded-xl border border-ink/15 bg-paper/50 px-4 py-2.5 font-mono text-base font-bold outline-none focus:border-vermilion-500 focus:bg-white"
            />
          </div>

          <div className="flex items-center gap-3">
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
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-ink py-2.5 text-sm font-bold text-paper hover:bg-vermilion-500 disabled:opacity-60"
            >
              <PlusCircle className="h-4 w-4" />
              <span>{submitting ? "Adding..." : "Add Seats"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
