import { useState } from "react";
import { ArrowRight, Eye, EyeOff, Lock, Mail, Sparkles, Ticket, User } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export function AuthPage({ onNotify }) {
  const { login, register } = useAuth();
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [registerAsAdmin, setRegisterAsAdmin] = useState(false);
  const [adminSecret, setAdminSecret] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      if (mode === "login") {
        await login({ email, password });
        onNotify?.("Welcome back to StagePass!");
      } else {
        const payload = { name, email, password };
        if (registerAsAdmin) {
          payload.role = "admin";
          payload.admin_secret = adminSecret;
        }
        await register(payload);
        onNotify?.("Account created — welcome to StagePass!");
      }
    } catch (err) {
      setError(err.message || "Authentication failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemoCredentials = (type) => {
    setMode("login");
    setError("");
    if (type === "admin") {
      setEmail("admin@stagepass.dev");
      setPassword("AdminPass123!");
    } else {
      setEmail("attendee@stagepass.dev");
      setPassword("Attendee123!");
    }
  };

  return (
    <div className="min-h-screen bg-paper">
      <div className="mx-auto grid min-h-screen max-w-7xl lg:grid-cols-12">
        {/* Editorial Left Panel */}
        <section className="relative flex flex-col justify-between overflow-hidden bg-ink px-8 py-10 text-paper lg:col-span-6 lg:px-14 lg:py-14">
          <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-vermilion-500/20 blur-3xl" />
          <div className="absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-amber-400/15 blur-3xl" />

          <div className="relative flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/15">
              <Ticket className="h-6 w-6 text-vermilion-500" />
            </div>
            <div>
              <h1 className="font-serif text-3xl tracking-tight">StagePass</h1>
              <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-paper/60">
                Curated Live Experiences
              </p>
            </div>
          </div>

          <div className="relative my-12 space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1 text-xs font-medium text-amber-200">
              <Sparkles className="h-3.5 w-3.5" />
              Real-time seat inventory & instant digital passes
            </span>
            <h2 className="font-serif text-4xl leading-[1.08] tracking-tight sm:text-5xl">
              Front-row access to concerts, summits, sports, and theatre.
            </h2>
            <p className="max-w-md text-base leading-relaxed text-paper/75">
              Browse upcoming shows, filter by venue or budget, reserve verified seats in seconds,
              and manage cancellations effortlessly before curtain call.
            </p>
          </div>

          <div className="relative grid grid-cols-3 gap-4 border-t border-white/15 pt-6">
            <div>
              <p className="font-mono text-xl font-semibold text-white">JWT</p>
              <p className="text-xs text-paper/60">Protected API routes</p>
            </div>
            <div>
              <p className="font-mono text-xl font-semibold text-white">Atomic</p>
              <p className="text-xs text-paper/60">Zero-oversell seats</p>
            </div>
            <div>
              <p className="font-mono text-xl font-semibold text-white">Instant</p>
              <p className="text-xs text-paper/60">Pass & refund flow</p>
            </div>
          </div>
        </section>

        {/* Auth Form Right Panel */}
        <section className="flex items-center justify-center px-6 py-12 lg:col-span-6 lg:px-14">
          <div className="w-full max-w-md">
            <div className="mb-8 flex rounded-full border border-ink/10 bg-white p-1 shadow-sm">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setError("");
                }}
                className={`flex-1 rounded-full py-2 text-sm font-semibold transition ${
                  mode === "login" ? "bg-ink text-paper" : "text-ink/70 hover:text-ink"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("register");
                  setError("");
                }}
                className={`flex-1 rounded-full py-2 text-sm font-semibold transition ${
                  mode === "register" ? "bg-ink text-paper" : "text-ink/70 hover:text-ink"
                }`}
              >
                Create Account
              </button>
            </div>

            <div className="rounded-2xl border border-ink/10 bg-white p-7 shadow-ticket">
              <h3 className="font-serif text-3xl text-ink">
                {mode === "login" ? "Welcome back" : "Claim your pass"}
              </h3>
              <p className="mt-1 text-sm text-ink/60">
                {mode === "login"
                  ? "Sign in to explore upcoming events and manage your bookings."
                  : "Create an attendee account to book tickets in seconds."}
              </p>

              {error && (
                <div
                  role="alert"
                  className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
                >
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                {mode === "register" && (
                  <div>
                    <label
                      htmlFor="auth-name"
                      className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink/70"
                    >
                      Full Name
                    </label>
                    <div className="relative">
                      <User className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-ink/40" />
                      <input
                        id="auth-name"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Maya Lin"
                        className="w-full rounded-xl border border-ink/15 bg-paper/50 py-2.5 pl-10 pr-4 text-sm text-ink outline-none transition focus:border-vermilion-500 focus:bg-white"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="auth-email"
                    className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink/70"
                  >
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-ink/40" />
                    <input
                      id="auth-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full rounded-xl border border-ink/15 bg-paper/50 py-2.5 pl-10 pr-4 text-sm text-ink outline-none transition focus:border-vermilion-500 focus:bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="auth-password"
                    className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink/70"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-ink/40" />
                    <input
                      id="auth-password"
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={mode === "register" ? 8 : 1}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={mode === "register" ? "Minimum 8 characters" : "Enter password"}
                      className="w-full rounded-xl border border-ink/15 bg-paper/50 py-2.5 pl-10 pr-10 text-sm text-ink outline-none transition focus:border-vermilion-500 focus:bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-3 top-2.5 text-ink/45 hover:text-ink"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {mode === "register" && (
                  <div className="rounded-xl border border-ink/10 bg-paper/60 p-3">
                    <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-ink/80">
                      <input
                        type="checkbox"
                        checked={registerAsAdmin}
                        onChange={(e) => setRegisterAsAdmin(e.target.checked)}
                        className="h-4 w-4 rounded border-ink/20 text-vermilion-500 focus:ring-vermilion-500"
                      />
                      Register as Organizer / Admin (requires invite secret)
                    </label>
                    {registerAsAdmin && (
                      <input
                        type="password"
                        required
                        value={adminSecret}
                        onChange={(e) => setAdminSecret(e.target.value)}
                        placeholder="Enter admin invitation secret"
                        className="mt-2.5 w-full rounded-lg border border-ink/15 bg-white px-3 py-2 text-xs text-ink outline-none focus:border-vermilion-500"
                      />
                    )}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-vermilion-500 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-vermilion-600 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <span>
                    {submitting
                      ? "Please wait..."
                      : mode === "login"
                        ? "Sign In to StagePass"
                        : "Create Account"}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              <div className="mt-6 border-t border-ink/10 pt-5">
                <p className="mb-2.5 font-mono text-[11px] uppercase tracking-wider text-ink/50">
                  Quick Demo Fill
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => fillDemoCredentials("user")}
                    className="rounded-lg border border-ink/15 bg-paper px-3 py-2 text-xs font-semibold text-ink transition hover:border-ink/40"
                  >
                    Demo Attendee
                  </button>
                  <button
                    type="button"
                    onClick={() => fillDemoCredentials("admin")}
                    className="rounded-lg border border-ink/15 bg-paper px-3 py-2 text-xs font-semibold text-ink transition hover:border-vermilion-500 hover:text-vermilion-600"
                  >
                    Demo Admin
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
