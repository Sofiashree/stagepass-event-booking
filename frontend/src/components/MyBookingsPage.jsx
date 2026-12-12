import { useState } from "react";
import { Ban, Calendar, CheckCircle2, MapPin, Ticket } from "lucide-react";
import { formatCurrency, formatEventDate, isEventStarted } from "../utils/format";

export function MyBookingsPage({ bookings, loading, onCancelBooking, onBrowseEvents }) {
  const [confirmingId, setConfirmingId] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const handleConfirmCancel = async (bookingId) => {
    setBusyId(bookingId);
    try {
      await onCancelBooking(bookingId);
      setConfirmingId(null);
    } finally {
      setBusyId(null);
    }
  };

  if (loading) {
    return (
      <div className="grid gap-4 md:grid-cols-2">
        {[1, 2].map((item) => (
          <div
            key={item}
            className="h-44 animate-pulse rounded-2xl border border-ink/10 bg-white/70"
          />
        ))}
      </div>
    );
  }

  if (!bookings.length) {
    return (
      <div className="rounded-2xl border border-dashed border-ink/20 bg-white px-6 py-16 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-vermilion-50 text-vermilion-500">
          <Ticket className="h-7 w-7" />
        </div>
        <h3 className="mt-4 font-serif text-3xl text-ink">No bookings yet</h3>
        <p className="mx-auto mt-2 max-w-md text-sm text-ink/65">
          Once you reserve seats for an upcoming concert, conference, match, or play, your digital
          passes will appear here.
        </p>
        <button
          type="button"
          onClick={onBrowseEvents}
          className="mt-6 rounded-xl bg-ink px-5 py-2.5 text-sm font-bold text-paper transition hover:bg-vermilion-500"
        >
          Browse Upcoming Events
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {bookings.map((booking) => {
        const started = isEventStarted(booking.event.date_time);
        const isCancelled = booking.status === "cancelled";
        const canCancel = !isCancelled && !started;

        return (
          <article
            key={booking.id}
            className="flex flex-col justify-between gap-5 rounded-2xl border border-ink/10 bg-white p-6 shadow-ticket md:flex-row md:items-center"
          >
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-xs font-bold uppercase tracking-wider ${
                    isCancelled
                      ? "bg-slate-100 text-slate-600"
                      : "bg-emerald-100 text-emerald-800"
                  }`}
                >
                  {isCancelled ? (
                    <Ban className="h-3.5 w-3.5" />
                  ) : (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  )}
                  {booking.status}
                </span>
                <span className="rounded-md bg-paper px-2 py-0.5 font-mono text-xs text-ink/70">
                  {booking.event.event_code}
                </span>
                <span className="font-mono text-xs text-ink/45">
                  Ref: {booking.id.slice(0, 8)}
                </span>
              </div>

              <h3 className="font-serif text-2xl text-ink">{booking.event.name}</h3>

              <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-ink/70">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-vermilion-500" />
                  {booking.event.venue}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-vermilion-500" />
                  {formatEventDate(booking.event.date_time)}
                </span>
              </div>

              <p className="text-xs text-ink/50">
                Booked on {formatEventDate(booking.booked_at)}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-5 border-t border-dashed border-ink/15 pt-4 md:border-l md:border-t-0 md:pl-6 md:pt-0">
              <div className="text-left md:text-right">
                <p className="font-mono text-xs uppercase tracking-wider text-ink/50">
                  {booking.tickets} {booking.tickets === 1 ? "Ticket" : "Tickets"}
                </p>
                <p className="font-mono text-2xl font-bold text-ink">
                  {formatCurrency(booking.total_price)}
                </p>
              </div>

              {canCancel && confirmingId !== booking.id && (
                <button
                  type="button"
                  onClick={() => setConfirmingId(booking.id)}
                  className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-bold text-rose-700 transition hover:bg-rose-600 hover:text-white"
                >
                  Cancel
                </button>
              )}

              {canCancel && confirmingId === booking.id && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={busyId === booking.id}
                    onClick={() => handleConfirmCancel(booking.id)}
                    className="rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-60"
                  >
                    {busyId === booking.id ? "Cancelling..." : "Confirm Cancel"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingId(null)}
                    className="rounded-xl border border-ink/15 px-3 py-2 text-xs font-semibold text-ink/70 hover:bg-paper"
                  >
                    Keep
                  </button>
                </div>
              )}

              {!canCancel && (
                <span className="rounded-xl bg-slate-100 px-3.5 py-2 text-xs font-semibold text-slate-500">
                  {isCancelled ? "Cancelled" : "Event Started"}
                </span>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
