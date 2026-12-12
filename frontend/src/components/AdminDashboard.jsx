import { useState } from "react";
import { Edit3, Plus, PlusCircle, Trash2 } from "lucide-react";
import { formatCurrency, formatEventDate, getCategoryMeta } from "../utils/format";

export function AdminDashboard({
  events,
  includePast,
  onToggleIncludePast,
  onCreateClick,
  onEditClick,
  onAddSeatsClick,
  onDeleteEvent,
}) {
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-ink/10 bg-white p-5 shadow-ticket">
        <div>
          <h2 className="font-serif text-3xl text-ink">Event Operations Studio</h2>
          <p className="text-sm text-ink/65">
            Create new events, adjust pricing or schedules, expand venue capacity, or retire shows.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-ink/15 bg-paper px-3.5 py-2 text-xs font-semibold text-ink/80">
            <input
              type="checkbox"
              checked={includePast}
              onChange={(e) => onToggleIncludePast(e.target.checked)}
              className="h-4 w-4 rounded border-ink/20 text-vermilion-500 focus:ring-vermilion-500"
            />
            Include past events
          </label>

          <button
            type="button"
            onClick={onCreateClick}
            className="inline-flex items-center gap-2 rounded-xl bg-vermilion-500 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-vermilion-600"
          >
            <Plus className="h-4 w-4" />
            <span>Add Event</span>
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-ink/10 bg-white shadow-ticket">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-ink/10 bg-paper text-[11px] font-bold uppercase tracking-wider text-ink/60">
                <th className="px-5 py-3.5">Code</th>
                <th className="px-5 py-3.5">Event & Venue</th>
                <th className="px-5 py-3.5">Category</th>
                <th className="px-5 py-3.5">Date & Time</th>
                <th className="px-5 py-3.5">Price</th>
                <th className="px-5 py-3.5">Seats</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10">
              {events.map((event) => {
                const cat = getCategoryMeta(event.category);
                return (
                  <tr key={event.id} className="transition hover:bg-paper/50">
                    <td className="whitespace-nowrap px-5 py-4 font-mono text-xs font-semibold text-ink">
                      {event.event_code}
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-semibold text-ink">{event.name}</p>
                      <p className="text-xs text-ink/60">{event.venue}</p>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${cat.badgeClass}`}
                      >
                        {cat.label}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-xs text-ink/75">
                      {formatEventDate(event.date_time)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 font-mono font-semibold text-ink">
                      {formatCurrency(event.ticket_price)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 font-mono font-semibold">
                      <span
                        className={
                          event.seats_available === 0 ? "text-rose-600" : "text-ink"
                        }
                      >
                        {event.seats_available}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onAddSeatsClick(event)}
                          title="Add seats"
                          className="inline-flex items-center gap-1 rounded-lg border border-ink/15 bg-paper px-2.5 py-1.5 text-xs font-semibold text-ink transition hover:border-ink/40"
                        >
                          <PlusCircle className="h-3.5 w-3.5 text-emerald-600" />
                          <span>Seats</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onEditClick(event)}
                          title="Edit event"
                          className="inline-flex items-center gap-1 rounded-lg border border-ink/15 bg-paper px-2.5 py-1.5 text-xs font-semibold text-ink transition hover:border-ink/40"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          <span>Edit</span>
                        </button>

                        {confirmDeleteId === event.id ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteEvent(event.id);
                                setConfirmDeleteId(null);
                              }}
                              className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-rose-700"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-lg border border-ink/15 px-2 py-1.5 text-xs font-semibold text-ink/70"
                            >
                              No
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(event.id)}
                            title="Delete event"
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-600 hover:text-white"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Delete</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}

              {events.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-sm text-ink/55">
                    No events found. Click “Add Event” to publish your first show.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
