/**
 * Kyiv wall-clock formatting shared by server code (emails) and the client
 * (subscriber list). The server runs in UTC, so every "when did this happen"
 * value is rendered in Europe/Kyiv explicitly instead of the machine zone.
 */

export const KYIV_TZ = "Europe/Kyiv";

/** «16.12.2026, 22:14» у київському часі; «—» for a missing/invalid value. */
export function kyivStamp(input: string | number | Date | null | undefined): string {
  if (input === null || input === undefined || input === "") return "—";
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) return "—";
  const parts = new Intl.DateTimeFormat("uk-UA", {
    timeZone: KYIV_TZ,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("day")}.${get("month")}.${get("year")}, ${get("hour")}:${get("minute")}`;
}
