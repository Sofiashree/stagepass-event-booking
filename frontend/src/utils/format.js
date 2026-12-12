export function formatCurrency(value) {
  const num = Number(value);
  if (Number.isNaN(num)) return "$0.00";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  }).format(num);
}

export function formatEventDate(isoString) {
  const date = new Date(isoString);
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function toDateTimeLocalValue(isoString) {
  if (!isoString) return "";
  const date = new Date(isoString);
  const offset = date.getTimezoneOffset();
  const local = new Date(date.getTime() - offset * 60 * 1000);
  return local.toISOString().slice(0, 16);
}

export function isEventStarted(isoString) {
  return new Date(isoString).getTime() <= Date.now();
}

export const CATEGORY_META = {
  concert: {
    label: "Concert",
    badgeClass: "bg-amber-100 text-amber-900 border-amber-200",
    accentClass: "from-amber-500 to-vermilion-500",
  },
  conference: {
    label: "Conference",
    badgeClass: "bg-indigo-100 text-indigo-900 border-indigo-200",
    accentClass: "from-indigo-600 to-sky-500",
  },
  sports: {
    label: "Sports",
    badgeClass: "bg-emerald-100 text-emerald-900 border-emerald-200",
    accentClass: "from-emerald-600 to-teal-500",
  },
  theatre: {
    label: "Theatre",
    badgeClass: "bg-rose-100 text-rose-900 border-rose-200",
    accentClass: "from-rose-600 to-purple-600",
  },
};

export function getCategoryMeta(category) {
  const key = (category || "").toLowerCase();
  return (
    CATEGORY_META[key] || {
      label: category || "Event",
      badgeClass: "bg-slate-100 text-slate-800 border-slate-200",
      accentClass: "from-slate-700 to-slate-500",
    }
  );
}
