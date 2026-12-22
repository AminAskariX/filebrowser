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

  it("does not change Gregorian date input conversion", () => {
    expect(utcStartOfDaySecondsFromDateInput("2026-03-21")).toBe(Date.parse("2026-03-21T00:00:00Z") / 1000);
  });
});
