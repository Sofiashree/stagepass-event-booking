import { Calendar, MapPin, Ticket, Users } from "lucide-react";
import { formatCurrency, formatEventDate, getCategoryMeta, isEventStarted } from "../utils/format";

export function EventCard({ event, onBook }) {
  const soldOut = event.seats_available <= 0;
  const started = isEventStarted(event.date_time);
  const disabled = soldOut || started;
  const categoryMeta = getCategoryMeta(event.category);
  const lowSeats = !soldOut && event.seats_available <= 15;

  return (
    <article className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-ink/10 bg-white shadow-ticket transition duration-200 hover:-translate-y-0.5 hover:border-ink/25">
      <div>
        <div className={`h-1.5 w-full bg-gradient-to-r ${categoryMeta.accentClass}`} />

        <div className="p-5">
          <div className="flex items-center justify-between gap-2">
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${categoryMeta.badgeClass}`}
            >
              {categoryMeta.label}
            </span>
            <span className="rounded-md bg-paper px-2 py-0.5 font-mono text-[11px] font-medium text-ink/70">
              {event.event_code}
            </span>
          </div>

          <h3 className="mt-3 font-serif text-2xl leading-tight text-ink">{event.name}</h3>

          {event.description && (
            <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-ink/65">
              {event.description}
            </p>
          )}

          <dl className="mt-4 space-y-2 text-sm text-ink/80">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 shrink-0 text-vermilion-500" />
              <dd className="truncate font-medium">{event.venue}</dd>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 shrink-0 text-vermilion-500" />
              <dd>{formatEventDate(event.date_time)}</dd>
            </div>
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 shrink-0 text-vermilion-500" />
              <dd>
                {soldOut ? (
                  <span className="font-semibold text-rose-600">Sold out</span>
                ) : lowSeats ? (
                  <span className="font-semibold text-amber-700">
                    Only {event.seats_available} seats left
                  </span>
                ) : (
                  <span>{event.seats_available} seats available</span>
                )}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Perforated stub footer */}
      <div className="ticket-perforation border-t border-dashed border-ink/15 bg-paper/60 px-5 py-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-widest text-ink/50">
              Per Ticket
            </p>
            <p className="font-mono text-xl font-bold text-ink">
              {formatCurrency(event.ticket_price)}
            </p>
          </div>

          <button
            type="button"
            disabled={disabled}
            onClick={() => onBook(event)}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
              disabled
                ? "cursor-not-allowed bg-slate-200 text-slate-500"
                : "bg-vermilion-500 text-white shadow-sm hover:bg-vermilion-600"
            }`}
          >
            <Ticket className="h-4 w-4" />
            <span>{started ? "Started" : soldOut ? "Sold Out" : "Book"}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
