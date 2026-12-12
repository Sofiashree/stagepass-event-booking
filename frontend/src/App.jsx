import { useCallback, useEffect, useState } from "react";
import { CalendarDays, Sparkles, Ticket } from "lucide-react";
import { api } from "./api/client";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { AuthPage } from "./components/AuthPage";
import { Navbar } from "./components/Navbar";
import { SearchFilterBar } from "./components/SearchFilterBar";
import { EventCard } from "./components/EventCard";
import { BookingModal } from "./components/BookingModal";
import { MyBookingsPage } from "./components/MyBookingsPage";
import { AdminDashboard } from "./components/AdminDashboard";
import { EventFormModal } from "./components/EventFormModal";
import { AddSeatsModal } from "./components/AddSeatsModal";
import { Toast } from "./components/Toast";

const EMPTY_FILTERS = {
  name: "",
  venue: "",
  category: "all",
  start_date: "",
  end_date: "",
  min_price: "",
  max_price: "",
};

function StagePassWorkspace() {
  const { token, user, initializing, logout } = useAuth();
  const [activeTab, setActiveTab] = useState("events");
  const [events, setEvents] = useState([]);
  const [adminEvents, setAdminEvents] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [includePastAdmin, setIncludePastAdmin] = useState(false);

  const [loadingEvents, setLoadingEvents] = useState(false);
  const [loadingBookings, setLoadingBookings] = useState(false);

  const [bookingTarget, setBookingTarget] = useState(null);
  const [editingEvent, setEditingEvent] = useState(null);
  const [showEventForm, setShowEventForm] = useState(false);
  const [seatsTarget, setSeatsTarget] = useState(null);
  const [toast, setToast] = useState(null);

  const notify = useCallback((message, type = "success") => {
    setToast({ message, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const fetchUpcomingEvents = useCallback(async () => {
    if (!token) return;
    setLoadingEvents(true);
    try {
      const data = await api.listEvents(token);
      setEvents(data);
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setLoadingEvents(false);
    }
  }, [token, notify]);

  const fetchAdminEvents = useCallback(async () => {
    if (!token || user?.role !== "admin") return;
    try {
      const data = await api.listEvents(token, { includePast: includePastAdmin });
      setAdminEvents(data);
    } catch (err) {
      notify(err.message, "error");
    }
  }, [token, user?.role, includePastAdmin, notify]);

  const fetchBookings = useCallback(async () => {
    if (!token) return;
    setLoadingBookings(true);
    try {
      const data = await api.myBookings(token);
      setBookings(data);
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setLoadingBookings(false);
    }
  }, [token, notify]);

  useEffect(() => {
    if (!token) return;
    fetchUpcomingEvents();
    fetchBookings();
  }, [token, fetchUpcomingEvents, fetchBookings]);

  useEffect(() => {
    if (token && user?.role === "admin") {
      fetchAdminEvents();
    }
  }, [token, user?.role, includePastAdmin, fetchAdminEvents]);

  const handleSearch = async (nextFilters) => {
    setLoadingEvents(true);
    try {
      const hasFilters = Object.entries(nextFilters).some(
        ([k, v]) => v !== "" && !(k === "category" && v === "all")
      );
      const data = hasFilters
        ? await api.searchEvents(token, nextFilters)
        : await api.listEvents(token);
      setEvents(data);
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setLoadingEvents(false);
    }
  };

  const handleResetFilters = () => {
    setFilters(EMPTY_FILTERS);
    fetchUpcomingEvents();
  };

  const handleBookConfirm = async (eventId, tickets) => {
    await api.bookTickets(token, eventId, tickets);
    setBookingTarget(null);
    notify(`Reserved ${tickets} ${tickets === 1 ? "ticket" : "tickets"} successfully!`);
    await Promise.all([handleSearch(filters), fetchBookings(), fetchAdminEvents()]);
  };

  const handleCancelBooking = async (bookingId) => {
    try {
      await api.cancelBooking(token, bookingId);
      notify("Booking cancelled and seats returned to inventory.");
      await Promise.all([handleSearch(filters), fetchBookings(), fetchAdminEvents()]);
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const handleSaveEvent = async (payload, eventId) => {
    if (eventId) {
      await api.updateEvent(token, eventId, payload);
      notify("Event updated successfully.");
    } else {
      await api.createEvent(token, payload);
      notify("New event published!");
    }
    setShowEventForm(false);
    setEditingEvent(null);
    await Promise.all([handleSearch(filters), fetchAdminEvents()]);
  };

  const handleDeleteEvent = async (eventId) => {
    try {
      await api.deleteEvent(token, eventId);
      notify("Event deleted.");
      await Promise.all([handleSearch(filters), fetchBookings(), fetchAdminEvents()]);
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const handleAddSeatsConfirm = async (eventId, seats) => {
    await api.addSeats(token, eventId, seats);
    setSeatsTarget(null);
    notify(`Added ${seats} seats to event inventory.`);
    await Promise.all([handleSearch(filters), fetchAdminEvents()]);
  };

  if (initializing) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-paper">
        <div className="flex items-center gap-3 rounded-full border border-ink/10 bg-white px-5 py-3 shadow-sm">
          <Ticket className="h-5 w-5 animate-pulse text-vermilion-500" />
          <span className="text-sm font-semibold text-ink">Loading StagePass...</span>
        </div>
      </div>
    );
  }

  if (!token || !user) {
    return (
      <>
        <AuthPage onNotify={notify} />
        <Toast toast={toast} onDismiss={() => setToast(null)} />
      </>
    );
  }

  const totalSeatsAvailable = events.reduce((sum, evt) => sum + evt.seats_available, 0);
  const confirmedCount = bookings.filter((b) => b.status === "confirmed").length;

  return (
    <div className="min-h-screen bg-paper">
      <Navbar
        user={user}
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        onLogout={() => {
          logout();
          setActiveTab("events");
        }}
      />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {activeTab === "events" && (
          <div className="space-y-8">
            <section className="relative overflow-hidden rounded-3xl bg-ink px-7 py-8 text-paper shadow-ticket sm:px-10">
              <div className="absolute -right-16 -top-16 h-60 w-60 rounded-full bg-vermilion-500/20 blur-3xl" />
              <div className="relative flex flex-col justify-between gap-6 md:flex-row md:items-end">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-amber-200">
                    <Sparkles className="h-3.5 w-3.5" />
                    Upcoming Live Calendar
                  </span>
                  <h1 className="mt-3 font-serif text-4xl tracking-tight sm:text-5xl">
                    Discover your next unforgettable night.
                  </h1>
                  <p className="mt-2 max-w-2xl text-sm text-paper/75 sm:text-base">
                    Filter upcoming concerts, tech conferences, championship sports, and stage
                    productions. Every booking locks seats atomically in real time.
                  </p>
                </div>

                <div className="flex shrink-0 gap-4">
                  <div className="rounded-2xl border border-white/15 bg-white/5 px-4 py-3">
                    <p className="font-mono text-2xl font-bold text-white">{events.length}</p>
                    <p className="text-xs text-paper/65">Upcoming Shows</p>
                  </div>
                  <div className="rounded-2xl border border-white/15 bg-white/5 px-4 py-3">
                    <p className="font-mono text-2xl font-bold text-amber-300">
                      {totalSeatsAvailable}
                    </p>
                    <p className="text-xs text-paper/65">Open Seats</p>
                  </div>
                </div>
              </div>
            </section>

            <SearchFilterBar
              filters={filters}
              onChange={setFilters}
              onSearch={handleSearch}
              onReset={handleResetFilters}
              loading={loadingEvents}
            />

            {loadingEvents ? (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="h-72 animate-pulse rounded-2xl border border-ink/10 bg-white/70"
                  />
                ))}
              </div>
            ) : events.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-ink/20 bg-white px-6 py-16 text-center">
                <CalendarDays className="mx-auto h-10 w-10 text-ink/35" />
                <h3 className="mt-3 font-serif text-3xl text-ink">No matching upcoming events</h3>
                <p className="mt-1 text-sm text-ink/60">
                  Try widening your price or date range, or clear your active search filters.
                </p>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="mt-5 rounded-xl bg-ink px-4 py-2 text-sm font-semibold text-paper hover:bg-vermilion-500"
                >
                  Show All Upcoming Events
                </button>
              </div>
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {events.map((event) => (
                  <EventCard key={event.id} event={event} onBook={setBookingTarget} />
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "bookings" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="font-serif text-4xl text-ink">My Bookings</h1>
                <p className="mt-1 text-sm text-ink/65">
                  {confirmedCount} active {confirmedCount === 1 ? "pass" : "passes"} • Cancel any
                  confirmed reservation prior to event start.
                </p>
              </div>
            </div>

            <MyBookingsPage
              bookings={bookings}
              loading={loadingBookings}
              onCancelBooking={handleCancelBooking}
              onBrowseEvents={() => setActiveTab("events")}
            />
          </div>
        )}

        {activeTab === "admin" && user.role === "admin" && (
          <AdminDashboard
            events={adminEvents}
            includePast={includePastAdmin}
            onToggleIncludePast={setIncludePastAdmin}
            onCreateClick={() => {
              setEditingEvent(null);
              setShowEventForm(true);
            }}
            onEditClick={(evt) => {
              setEditingEvent(evt);
              setShowEventForm(true);
            }}
            onAddSeatsClick={setSeatsTarget}
            onDeleteEvent={handleDeleteEvent}
          />
        )}
      </main>

      {bookingTarget && (
        <BookingModal
          event={bookingTarget}
          onClose={() => setBookingTarget(null)}
          onConfirm={handleBookConfirm}
        />
      )}

      {showEventForm && (
        <EventFormModal
          initialEvent={editingEvent}
          onClose={() => {
            setShowEventForm(false);
            setEditingEvent(null);
          }}
          onSave={handleSaveEvent}
        />
      )}

      {seatsTarget && (
        <AddSeatsModal
          event={seatsTarget}
          onClose={() => setSeatsTarget(null)}
          onConfirm={handleAddSeatsConfirm}
        />
      )}

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <StagePassWorkspace />
    </AuthProvider>
  );
}
