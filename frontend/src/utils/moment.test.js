import { afterEach, describe, expect, it, vi } from "vitest";
import { formatTimestamp, fromNow, fromNowSeconds, utcStartOfDaySecondsFromDateInput } from "./moment.ts";

describe("relative timestamps", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("formats a share expiration in Unix seconds as a future date", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-10-21T12:00:00Z"));

    // A share with a duration of 240 hours (10 days).
    const expires = Math.floor(Date.parse("2026-10-31T12:00:00Z") / 1000);
    expect(fromNowSeconds(expires, "en-us")).toBe("next week");
  });

  it("preserves the existing millisecond default for other callers", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-10-21T12:00:00Z"));

    const threeDaysLaterMs = Date.parse("2026-10-24T12:00:00Z");
    expect(fromNow(threeDaysLaterMs, "en-us")).toBe("in 3 days");
    expect(fromNowSeconds(threeDaysLaterMs / 1000, "en-us")).toBe("in 3 days");
  });
});

describe("Persian timestamp presentation", () => {
  it("uses the Persian calendar for fa while keeping English Gregorian", () => {
    const date = new Date("2026-03-21T12:00:00Z");
    const options = { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit" };
    expect(formatTimestamp(date, "fa")).toBe(new Intl.DateTimeFormat("fa", { ...options, calendar: "persian" }).format(date));
    expect(formatTimestamp(date, "en")).toBe(new Intl.DateTimeFormat("en", options).format(date));
  });

  it("keeps the Persian calendar when seconds are hidden in file listings", () => {
    const date = new Date(2026, 2, 21, 12, 34, 56);
    const options = { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" };
    expect(formatTimestamp(date, "fa", { seconds: false })).toBe(
      new Intl.DateTimeFormat("fa", { ...options, calendar: "persian" }).format(date),
    );
    expect(formatTimestamp(date, "en", { seconds: false })).toBe(
      new Intl.DateTimeFormat("en", options).format(date),
    );
  });

  it("does not change Gregorian date input conversion", () => {
    expect(utcStartOfDaySecondsFromDateInput("2026-03-21")).toBe(Date.parse("2026-03-21T00:00:00Z") / 1000);
  });
});

describe("Persian calendar regression boundaries", () => {
  it.each([
    ["2025-03-20T12:00:00Z", "1403", "12", "30"],
    ["2025-03-21T12:00:00Z", "1404", "01", "01"],
    ["2026-03-21T12:00:00Z", "1405", "01", "01"],
  ])("formats %s at the expected Persian calendar boundary", (iso, year, month, day) => {
    const date = new Date(iso);
    // Noon UTC may cross a date boundary in extreme time zones.
    // Use local noon on the same Gregorian date instead.
    const localDate = new Date(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 12);
    const formatter = new Intl.DateTimeFormat("fa", {
      calendar: "persian", year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit",
    });
    const parts = formatter.formatToParts(localDate);
    const latin = (value) => value.replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)));
    for (const [type, expected] of [["year", year], ["month", month], ["day", day]]) {
      expect(latin(parts.find((part) => part.type === type).value)).toBe(expected);
    }
    expect(formatTimestamp(localDate, "fa")).toBe(formatter.format(localDate));
  });

  it("preserves seconds and milliseconds equivalence in Persian display", () => {
    const milliseconds = Date.parse("2025-03-21T12:00:00Z");
    expect(formatTimestamp(milliseconds / 1000, "fa", { unit: "seconds" }))
      .toBe(formatTimestamp(milliseconds, "fa"));
  });

  it("keeps relative share expiration independent of the display calendar", () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date("2025-03-20T12:00:00Z"));
      const expires = Date.parse("2025-03-21T12:00:00Z") / 1000;
      expect(fromNowSeconds(expires, "fa")).toBe(
        new Intl.RelativeTimeFormat("fa", { numeric: "auto" }).format(1, "day"),
      );
    } finally {
      vi.useRealTimers();
    }
  });
});
