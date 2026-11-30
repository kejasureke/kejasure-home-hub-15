import { describe, expect, it } from "vitest";
import { browserRedirectUrl, KEJASURE_LANDING_PAGE } from "./browserRedirect";

const visit = {
  hostname: "kejasureapp.lovable.app",
  pathname: "/",
  userAgent: "Mozilla/5.0 Chrome/140 Safari/537.36",
};

describe("browser landing-page redirect", () => {
  it("sends phone and computer browsers to kejasure.ke", () => {
    expect(browserRedirectUrl({ ...visit, userAgent: "Mozilla/5.0 (iPhone) Safari/604.1" })).toBe(KEJASURE_LANDING_PAGE);
    expect(browserRedirectUrl({ ...visit, userAgent: "Mozilla/5.0 (Windows NT 10.0) Chrome/140" })).toBe(KEJASURE_LANDING_PAGE);
  });

  it("keeps the Despia phone app on the application", () => {
    expect(browserRedirectUrl({ ...visit, userAgent: "Mozilla/5.0 Despia/1.0 iPhone" })).toBeNull();
  });

  it("keeps the installed desktop app on the application", () => {
    expect(browserRedirectUrl({ ...visit, installedDesktop: true })).toBeNull();
  });

  it("keeps the desktop wrapper on the application when it asks for the app", () => {
    expect(browserRedirectUrl({ ...visit, search: "?desktop=1" })).toBeNull();
    expect(browserRedirectUrl({ ...visit, search: "?desktop=0" })).toBe(KEJASURE_LANDING_PAGE);
  });

  it.each(["/privacy", "/terms", "/delete-account", "/~oauth", "/auth/callback"])(
    "keeps %s publicly accessible",
    (pathname) => expect(browserRedirectUrl({ ...visit, pathname })).toBeNull(),
  );

  it("accepts trailing slashes on public pages", () => {
    expect(browserRedirectUrl({ ...visit, pathname: "/privacy/" })).toBeNull();
  });

  it("does not redirect previews, development or installed-screen origins", () => {
    expect(browserRedirectUrl({ ...visit, hostname: "id-preview--example.lovable.app" })).toBeNull();
    expect(browserRedirectUrl({ ...visit, hostname: "localhost" })).toBeNull();
    expect(browserRedirectUrl({ ...visit, hostname: "tauri.localhost" })).toBeNull();
  });
});
