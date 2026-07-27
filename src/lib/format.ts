export function formatMoney(cents: number, currency = "USD") {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100);
}

export function monthlyEquivalent(cents: number, cycle: string) {
  switch (cycle) {
    case "yearly":
      return cents / 12;
    case "quarterly":
      return cents / 3;
    case "weekly":
      return cents * 4.345;
    default:
      return cents;
  }
}

export function annualEquivalent(cents: number, cycle: string) {
  return monthlyEquivalent(cents, cycle) * 12;
}

export function daysUntil(date: string | Date | null | undefined) {
  if (!date) return null;
  const d = typeof date === "string" ? new Date(date) : date;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const target = new Date(d);
  target.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - now.getTime()) / 86400000);
}

export function formatDate(date: string | Date | null | undefined) {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}