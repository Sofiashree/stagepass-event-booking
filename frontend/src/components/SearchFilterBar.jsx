import { RotateCcw, Search, SlidersHorizontal } from "lucide-react";

const CATEGORIES = ["all", "concert", "conference", "sports", "theatre"];

export function SearchFilterBar({ filters, onChange, onSearch, onReset, loading }) {
  const handleField = (key) => (e) => {
    onChange({ ...filters, [key]: e.target.value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSearch(filters);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-ink/10 bg-white p-5 shadow-ticket"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {CATEGORIES.map((category) => {
            const active = (filters.category || "all") === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => {
                  const next = { ...filters, category };
                  onChange(next);
                  onSearch(next);
                }}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider transition ${
                  active
                    ? "bg-ink text-paper"
                    : "border border-ink/10 bg-paper text-ink/70 hover:border-ink/30 hover:text-ink"
                }`}
              >
                {category === "all" ? "All Categories" : category}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink/60 hover:text-vermilion-600"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset filters
        </button>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-12">
        <div className="lg:col-span-3">
          <label htmlFor="filter-name" className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-ink/60">
            Event Name
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-ink/40" />
            <input
              id="filter-name"
              type="text"
              value={filters.name}
              onChange={handleField("name")}
              placeholder="Symphony, Summit, Derby..."
              className="w-full rounded-xl border border-ink/15 bg-paper/50 py-2 pl-9 pr-3 text-sm outline-none focus:border-vermilion-500 focus:bg-white"
            />
          </div>
        </div>

        <div className="lg:col-span-2">
          <label htmlFor="filter-venue" className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-ink/60">
            Venue
          </label>
          <input
            id="filter-venue"
            type="text"
            value={filters.venue}
            onChange={handleField("venue")}
            placeholder="Arena, Hall..."
            className="w-full rounded-xl border border-ink/15 bg-paper/50 px-3 py-2 text-sm outline-none focus:border-vermilion-500 focus:bg-white"
          />
        </div>

        <div className="lg:col-span-2">
          <label htmlFor="filter-start-date" className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-ink/60">
            From Date
          </label>
          <input
            id="filter-start-date"
            type="date"
            value={filters.start_date}
            onChange={handleField("start_date")}
            className="w-full rounded-xl border border-ink/15 bg-paper/50 px-3 py-2 text-sm outline-none focus:border-vermilion-500 focus:bg-white"
          />
        </div>

        <div className="lg:col-span-2">
          <label htmlFor="filter-end-date" className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-ink/60">
            To Date
          </label>
          <input
            id="filter-end-date"
            type="date"
            value={filters.end_date}
            onChange={handleField("end_date")}
            className="w-full rounded-xl border border-ink/15 bg-paper/50 px-3 py-2 text-sm outline-none focus:border-vermilion-500 focus:bg-white"
          />
        </div>

        <div className="flex items-end gap-2 lg:col-span-3">
          <div className="flex-1">
            <label htmlFor="filter-min-price" className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-ink/60">
              Min $
            </label>
            <input
              id="filter-min-price"
              type="number"
              min="0"
              step="1"
              value={filters.min_price}
              onChange={handleField("min_price")}
              placeholder="0"
              className="w-full rounded-xl border border-ink/15 bg-paper/50 px-2.5 py-2 text-sm outline-none focus:border-vermilion-500 focus:bg-white"
            />
          </div>
          <div className="flex-1">
            <label htmlFor="filter-max-price" className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-ink/60">
              Max $
            </label>
            <input
              id="filter-max-price"
              type="number"
              min="0"
              step="1"
              value={filters.max_price}
              onChange={handleField("max_price")}
              placeholder="500"
              className="w-full rounded-xl border border-ink/15 bg-paper/50 px-2.5 py-2 text-sm outline-none focus:border-vermilion-500 focus:bg-white"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            aria-label="Apply filters"
            className="inline-flex h-[38px] items-center justify-center gap-1.5 rounded-xl bg-ink px-4 text-sm font-semibold text-paper transition hover:bg-vermilion-500 disabled:opacity-60"
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span className="hidden xl:inline">Filter</span>
          </button>
        </div>
      </div>
    </form>
  );
}
