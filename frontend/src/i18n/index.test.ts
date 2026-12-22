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
