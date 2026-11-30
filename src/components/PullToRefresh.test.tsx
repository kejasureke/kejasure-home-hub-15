import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, cleanup, act } from "@testing-library/react";
import PullToRefresh from "./PullToRefresh";

afterEach(() => { cleanup(); delete window.kejasureDesktop; vi.restoreAllMocks(); });
const pull = (element: HTMLElement) => {
  fireEvent.touchStart(element, { touches: [{ clientX: 100, clientY: 0 }] });
  fireEvent.touchMove(element, { touches: [{ clientX: 100, clientY: 200 }] });
  fireEvent.touchEnd(element);
};
describe("Desktop refresh gesture isolation", () => {
  it("does not refresh a wide desktop window on a pull gesture", () => {
    vi.spyOn(window, "innerWidth", "get").mockReturnValue(769);
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Mozilla");
    const refresh = vi.fn(); const { getByText } = render(<PullToRefresh onRefresh={refresh}><p>Content</p></PullToRefresh>);
    pull(getByText("Content"));
    expect(refresh).not.toHaveBeenCalled();
  });
  it("does not refresh a narrow native desktop window on a pull gesture", () => {
    vi.spyOn(window, "innerWidth", "get").mockReturnValue(600);
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Mozilla");
    window.kejasureDesktop = { isDesktop: true, savePortfolio: vi.fn(), loadPortfolio: vi.fn(), notify: vi.fn(), setBadge: vi.fn(), pickFiles: vi.fn(), saveFile: vi.fn(), authenticate: vi.fn() };
    const refresh = vi.fn(); const { getByText } = render(<PullToRefresh onRefresh={refresh}><p>Content</p></PullToRefresh>);
    pull(getByText("Content"));
    expect(refresh).not.toHaveBeenCalled();
  });
  it("keeps pull-to-refresh working in Despia", async () => {
    vi.spyOn(window, "innerWidth", "get").mockReturnValue(1000);
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Despia");
    const refresh = vi.fn(); const { getByText } = render(<PullToRefresh onRefresh={refresh}><p>Content</p></PullToRefresh>);
    await act(async () => { pull(getByText("Content")); });
    expect(refresh).toHaveBeenCalledTimes(1);
  });
});