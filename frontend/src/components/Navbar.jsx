import { CalendarDays, LogOut, ShieldCheck, Ticket, User } from "lucide-react";

export function Navbar({ user, activeTab, onChangeTab, onLogout }) {
  const navItems = [
    { id: "events", label: "Discover Events", icon: CalendarDays },
    { id: "bookings", label: "My Bookings", icon: Ticket },
  ];

  if (user?.role === "admin") {
    navItems.push({ id: "admin", label: "Admin Studio", icon: ShieldCheck });
  }

  return (
    <header className="sticky top-0 z-30 border-b border-ink/10 bg-paper/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink text-paper shadow-sm">
            <Ticket className="h-5 w-5 text-vermilion-500" />
          </div>
          <div>
            <span className="font-serif text-2xl tracking-tight text-ink">StagePass</span>
            <span className="ml-2 hidden rounded-full border border-ink/15 px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-ink/60 sm:inline-block">
              Live Box Office
            </span>
          </div>
        </div>

        <nav className="flex items-center gap-1.5 rounded-full border border-ink/10 bg-white/80 p-1 shadow-sm">
          {navItems.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onChangeTab(id)}
                className={`flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-semibold transition ${
                  active
                    ? "bg-ink text-paper shadow-sm"
                    : "text-ink/70 hover:bg-ink/5 hover:text-ink"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-2 rounded-full border border-ink/10 bg-white px-3 py-1.5 sm:flex">
            <User className="h-4 w-4 text-ink/60" />
            <span className="text-sm font-semibold text-ink">{user?.name}</span>
            <span
              className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${
                user?.role === "admin"
                  ? "bg-vermilion-100 text-vermilion-700"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              {user?.role}
            </span>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 rounded-full border border-ink/15 bg-white px-3.5 py-1.5 text-sm font-semibold text-ink transition hover:border-vermilion-500 hover:text-vermilion-600"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign out</span>
          </button>
        </div>
      </div>
    </header>
  );
}
