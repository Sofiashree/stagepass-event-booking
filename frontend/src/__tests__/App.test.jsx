import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "../App";
import { EventCard } from "../components/EventCard";
import { BookingModal } from "../components/BookingModal";
import { MyBookingsPage } from "../components/MyBookingsPage";

const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
const pastDate = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();

describe("EventCard", () => {
  it("disables Book button when event is sold out or already started", () => {
    const onBook = vi.fn();

    const { rerender } = render(
      <EventCard
        event={{
          id: "evt-1",
          event_code: "CON-1",
          name: "Sold Out Show",
          venue: "Arena",
          category: "concert",
          date_time: futureDate,
          ticket_price: "50.00",
          seats_available: 0,
        }}
        onBook={onBook}
      />
    );

    const soldOutBtn = screen.getByRole("button", { name: /sold out/i });
    expect(soldOutBtn).toBeDisabled();

    rerender(
      <EventCard
        event={{
          id: "evt-2",
          event_code: "CON-2",
          name: "Past Show",
          venue: "Arena",
          category: "concert",
          date_time: pastDate,
          ticket_price: "50.00",
          seats_available: 20,
        }}
        onBook={onBook}
      />
    );

    const startedBtn = screen.getByRole("button", { name: /started/i });
    expect(startedBtn).toBeDisabled();
  });

  it("enables Book button for upcoming events with available seats", async () => {
    const user = userEvent.setup();
    const onBook = vi.fn();
    const event = {
      id: "evt-3",
      event_code: "CON-3",
      name: "Live Symphony",
      venue: "Philharmonic",
      category: "concert",
      date_time: futureDate,
      ticket_price: "75.00",
      seats_available: 12,
    };

    render(<EventCard event={event} onBook={onBook} />);
    const bookBtn = screen.getByRole("button", { name: /^book$/i });
    expect(bookBtn).toBeEnabled();

    await user.click(bookBtn);
    expect(onBook).toHaveBeenCalledWith(event);
  });
});

describe("BookingModal", () => {
  it("calculates live total and submits ticket count", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    const onClose = vi.fn();

    render(
      <BookingModal
        event={{
          id: "evt-1",
          event_code: "SUM-1",
          name: "AI Summit",
          venue: "Metro Hall",
          category: "conference",
          date_time: futureDate,
          ticket_price: "60.00",
          seats_available: 5,
        }}
        onClose={onClose}
        onConfirm={onConfirm}
      />
    );

    await user.click(screen.getByRole("button", { name: /increase tickets/i }));
    await user.click(screen.getByRole("button", { name: /increase tickets/i }));

    expect(screen.getAllByText("$180.00").length).toBeGreaterThan(0);

    await user.click(screen.getByRole("button", { name: /confirm booking/i }));
    expect(onConfirm).toHaveBeenCalledWith("evt-1", 3);
  });
});

describe("MyBookingsPage", () => {
  it("shows Cancel only for confirmed upcoming bookings and triggers confirmation", async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn().mockResolvedValue(undefined);

    render(
      <MyBookingsPage
        loading={false}
        onBrowseEvents={vi.fn()}
        onCancelBooking={onCancel}
        bookings={[
          {
            id: "bk-11111111",
            tickets: 2,
            total_price: "100.00",
            booked_at: new Date().toISOString(),
            status: "confirmed",
            event: {
              event_code: "EVT-1",
              name: "Upcoming Jazz",
              venue: "Blue Note",
              date_time: futureDate,
            },
          },
          {
            id: "bk-22222222",
            tickets: 1,
            total_price: "40.00",
            booked_at: new Date().toISOString(),
            status: "cancelled",
            event: {
              event_code: "EVT-2",
              name: "Cancelled Gala",
              venue: "Opera House",
              date_time: futureDate,
            },
          },
        ]}
      />
    );

    const cancelButtons = screen.getAllByRole("button", { name: /^cancel$/i });
    expect(cancelButtons).toHaveLength(1);

    await user.click(cancelButtons[0]);
    await user.click(screen.getByRole("button", { name: /confirm cancel/i }));
    expect(onCancel).toHaveBeenCalledWith("bk-11111111");
  });
});

describe("App authentication and role-based UI", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("renders AuthPage when unauthenticated and logs in to show dashboard", async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, "fetch").mockImplementation((url) => {
      if (url.includes("/api/auth/login")) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              access_token: "fake-jwt",
              token_type: "bearer",
              user: { id: "u1", name: "Admin User", email: "admin@stagepass.dev", role: "admin" },
            }),
            { status: 200, headers: { "Content-Type": "application/json" } }
          )
        );
      }
      if (url.includes("/api/auth/me")) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              id: "u1",
              name: "Admin User",
              email: "admin@stagepass.dev",
              role: "admin",
            }),
            { status: 200, headers: { "Content-Type": "application/json" } }
          )
        );
      }
      return Promise.resolve(
        new Response(JSON.stringify([]), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        })
      );
    });

    render(<App />);
    expect(screen.getByText(/welcome back/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /demo admin/i }));
    await user.click(screen.getByRole("button", { name: /sign in to stagepass/i }));

    await waitFor(() => {
      expect(screen.getByText(/discover your next unforgettable night/i)).toBeInTheDocument();
    });
    expect(screen.getByRole("button", { name: /admin studio/i })).toBeInTheDocument();
  });
});
