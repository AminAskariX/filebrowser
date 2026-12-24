import { afterEach, describe, expect, it, vi } from "vitest";
import i18n, { detectLocale, isRtl, setLocale, toStandardLocale } from "./index.ts";

function setBrowserLocales(language: string, languages: string[]) {
  vi.stubGlobal("navigator", { language, languages });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("detectLocale", () => {
  it("maps Hong Kong Chinese to Traditional Chinese", () => {
    setBrowserLocales("zh-HK", ["zh-HK", "zh-TW", "en-US"]);

    expect(detectLocale()).toBe("zhTW");
  });

  it("checks the next preferred language when an earlier one is unsupported", () => {
    setBrowserLocales("xx-XX", ["xx-XX", "zh-TW", "en-US"]);

    expect(detectLocale()).toBe("zhTW");
  });

  it("falls back to navigator.language when navigator.languages is empty", () => {
    setBrowserLocales("zh-HK", []);

    expect(detectLocale()).toBe("zhTW");
  });

  it("keeps the existing Simplified Chinese fallback for generic zh", () => {
    setBrowserLocales("zh", ["zh"]);

    expect(detectLocale()).toBe("zhCN");
  });

  it("keeps the existing regional fallback for other languages", () => {
    setBrowserLocales("sv", ["sv"]);

    expect(detectLocale()).toBe("svSE");
  });
});

describe("Persian locale", () => {
  afterEach(async () => {
    await setLocale("en");
  });

  it.each(["fa", "fa-IR", "fa-AF"])("detects Persian from %s", (tag) => {
    setBrowserLocales(tag, [tag, "en-US"]);
    expect(detectLocale()).toBe("fa");
    expect(toStandardLocale("fa")).toBe("fa");
  });

  it("switches between RTL locales without losing document direction", async () => {
    await setLocale("fa");
    await setLocale("ar");
    expect(document.documentElement.lang).toBe(toStandardLocale("ar"));
    expect(document.documentElement.dir).toBe("rtl");
    expect(document.body.classList.contains("rtl")).toBe(true);

    await setLocale("fa");
    expect(document.documentElement.lang).toBe("fa");
    expect(document.documentElement.dir).toBe("rtl");
    expect(document.body.classList.contains("rtl")).toBe(true);
  });

  it("clears Persian direction when an unsupported locale falls back to English", async () => {
    await setLocale("fa");
    await setLocale("unsupported-locale");

    expect(i18n.global.locale.value).toBe("en");
    expect(document.documentElement.lang).toBe("en");
    expect(document.documentElement.dir).toBe("ltr");
    expect(document.body.classList.contains("rtl")).toBe(false);
  });

  it("loads Persian and restores LTR when switching back to English", async () => {
    await setLocale("fa");
    expect(i18n.global.locale.value).toBe("fa");
    expect(i18n.global.t("general.home", { suffix: "" })).toBe("خانه");
    expect(isRtl()).toBe(true);
    expect(document.documentElement.lang).toBe("fa");
    expect(document.documentElement.dir).toBe("rtl");
    expect(document.body.classList.contains("rtl")).toBe(true);

    await setLocale("en");
    expect(isRtl()).toBe(false);
    expect(document.documentElement.lang).toBe("en");
    expect(document.documentElement.dir).toBe("ltr");
    expect(document.body.classList.contains("rtl")).toBe(false);
  });
});

describe("Persian translation completeness", () => {
  function flatten(messages: Record<string, unknown>, prefix = ""): Record<string, string> {
    const result: Record<string, string> = {};
    for (const [key, value] of Object.entries(messages)) {
      const path = prefix ? `${prefix}.${key}` : key;
      if (typeof value === "string") {
        result[path] = value;
      } else if (value && typeof value === "object") {
        Object.assign(result, flatten(value as Record<string, unknown>, path));
      }
    }
    return result;
  }

  it("keeps Persian keys and named interpolation parameters aligned with English", async () => {
    const english = flatten((await import("./locales/en.json")).default);
    const persian = flatten((await import("./locales/fa.json")).default);
    expect(Object.keys(persian).sort()).toEqual(Object.keys(english).sort());
    const parameters = (message: string) =>
      Array.from(message.matchAll(/\{([A-Za-z_][A-Za-z0-9_]*)\}/g), (match) => match[1]).sort();
    for (const [key, message] of Object.entries(english)) {
      expect(persian[key]?.trim(), `${key}: empty Persian translation`).toBeTruthy();
      expect(parameters(persian[key] ?? ""), key).toEqual(parameters(message));
    }
  });
});
