const API_BASE = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function request(path, { method = "GET", body, token } = {}) {
  const headers = {
    "Content-Type": "application/json",
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  let payload = null;
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    payload = await response.json();
  }

  if (!response.ok) {
    let message = "An unexpected error occurred.";
    if (payload?.detail) {
      if (typeof payload.detail === "string") {
        message = payload.detail;
      } else if (Array.isArray(payload.detail)) {
        message = payload.detail
          .map((item) => item.msg || item.message || JSON.stringify(item))
          .join("; ");
      }
    }
    throw new ApiError(message, response.status);
  }

  return payload;
}

export const api = {
  register: (data) => request("/api/auth/register", { method: "POST", body: data }),
  login: (data) => request("/api/auth/login", { method: "POST", body: data }),
  me: (token) => request("/api/auth/me", { token }),

  listEvents: (token, { includePast = false } = {}) =>
    request(`/api/events${includePast ? "?include_past=true" : ""}`, { token }),

  searchEvents: (token, filters = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== "" && value !== null && value !== undefined && value !== "all") {
        params.set(key, String(value));
      }
    });
    const qs = params.toString();
    return request(`/api/events/search${qs ? `?${qs}` : ""}`, { token });
  },

  createEvent: (token, data) => request("/api/events", { method: "POST", body: data, token }),
  updateEvent: (token, eventId, data) =>
    request(`/api/events/${eventId}`, { method: "PUT", body: data, token }),
  deleteEvent: (token, eventId) =>
    request(`/api/events/${eventId}`, { method: "DELETE", token }),
  addSeats: (token, eventId, seats) =>
    request(`/api/events/${eventId}/add-seats`, { method: "POST", body: { seats }, token }),

  bookTickets: (token, eventId, tickets) =>
    request(`/api/events/${eventId}/book`, { method: "POST", body: { tickets }, token }),
  myBookings: (token) => request("/api/bookings/me", { token }),
  cancelBooking: (token, bookingId) =>
    request(`/api/bookings/${bookingId}/cancel`, { method: "POST", token }),
};
