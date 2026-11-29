import { describe, expect, it } from "vitest";
import { israelCalendarDate } from "./israel-day";

describe("israelCalendarDate", () => {
  it("formats YYYY-MM-DD in Asia/Jerusalem", () => {
    const formatted = israelCalendarDate(new Date("2026-11-29T20:00:00Z"));
    expect(formatted).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});