import { useState } from "react";
import { Minus, Plus, Ticket, X } from "lucide-react";
import { formatCurrency, formatEventDate } from "../utils/format";

export function BookingModal({ event, onClose, onConfirm }) {
  const [tickets, setTickets] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (!event) return null;

  const maxTickets = event.seats_available;
  const totalPrice = Number(event.ticket_price) * (Number.isInteger(tickets) ? tickets : 0);

  const handleTicketsChange = (value) => {
    setError("");
    const parsed = Number(value);
    if (!Number.isInteger(parsed) || parsed < 1) {
      setTickets(1);
      return;
    }
    setTickets(Math.min(parsed, maxTickets));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!Number.isInteger(tickets) || tickets < 1 || tickets > maxTickets) {
      setError(`Please select between 1 and ${maxTickets} tickets.`);
      return;
    }

    setSubmitting(true);
    try {
      await onConfirm(event.id, tickets);
    } catch (err) {
      setError(err.message || "Unable to complete booking.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-ink/10 bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-ink/10 bg-paper px-6 py-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-vermilion-600">
              {event.event_code}
            </p>
            <h2 id="booking-modal-title" className="font-serif text-2xl text-ink">
              {event.name}
            </h2>
            <p className="mt-0.5 text-xs text-ink/60">
              {event.venue} • {formatEventDate(event.date_time)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking dialog"
            className="rounded-lg p-1 text-ink/50 hover:bg-ink/5 hover:text-ink"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-800">
              {error}
            </div>
          )}

          <div>
            <div className="mb-2 flex items-center justify-between">
              <label
                htmlFor="ticket-quantity"
                className="text-xs font-bold uppercase tracking-wider text-ink/70"
              >
                Number of Tickets
              </label>
              <span className="font-mono text-xs text-ink/60">
                {event.seats_available} available
              </span>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label="Decrease tickets"
                onClick={() => handleTicketsChange(tickets - 1)}
                disabled={tickets <= 1}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-ink/15 bg-paper text-ink transition hover:border-ink/40 disabled:opacity-40"
              >
                <Minus className="h-4 w-4" />
              </button>

              <input
                id="ticket-quantity"
                type="number"
                min={1}
                max={maxTickets}
                step={1}
                value={tickets}
                onChange={(e) => handleTicketsChange(e.target.value)}
                className="h-11 flex-1 rounded-xl border border-ink/15 bg-white text-center font-mono text-lg font-bold text-ink outline-none focus:border-vermilion-500"
              />

              <button
                type="button"
                aria-label="Increase tickets"
                onClick={() => handleTicketsChange(tickets + 1)}
                disabled={tickets >= maxTickets}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-ink/15 bg-paper text-ink transition hover:border-ink/40 disabled:opacity-40"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-ink/10 bg-paper/70 p-4">
            <div className="flex items-center justify-between text-sm text-ink/70">
              <span>
                {tickets} × {formatCurrency(event.ticket_price)}
              </span>
              <span className="font-mono">{formatCurrency(totalPrice)}</span>
            </div>
            <div className="mt-2.5 flex items-center justify-between border-t border-dashed border-ink/15 pt-2.5">
              <span className="text-sm font-bold text-ink">Total Due</span>
              <span className="font-mono text-xl font-bold text-vermilion-600">
                {formatCurrency(totalPrice)}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-ink/15 py-2.5 text-sm font-semibold text-ink transition hover:bg-paper"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-vermilion-500 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-vermilion-600 disabled:opacity-60"
            >
              <Ticket className="h-4 w-4" />
              <span>{submitting ? "Booking..." : "Confirm Booking"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
