import { gameConfig } from "@/config/game";

/** Calendar date (YYYY-MM-DD) in Asia/Jerusalem for bonus eligibility. */
export function israelCalendarDate(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: gameConfig.economy.timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}