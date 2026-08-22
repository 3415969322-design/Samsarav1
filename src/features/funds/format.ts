export function formatMoney(value: string | number | null, currency = "CNY") {
  if (value === null || value === "") return "--";

  return new Intl.NumberFormat("zh-CN", {
    currency,
    maximumFractionDigits: 2,
    style: "currency",
  }).format(Number(value));
}

export function formatDate(value: Date | string | null) {
  if (!value) return "尚未更新";

  return new Intl.DateTimeFormat("zh-CN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function formatPercentage(value: string | number | null, digits = 2) {
  if (value === null || value === "") return "--";

  return `${Number(value).toFixed(digits)}%`;
}

export function readStringRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}
