import { beforeEach, describe, expect, it, vi } from "vitest";

const rpc = vi.hoisted(() => vi.fn());
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc } }));
import { editWorkspaceListings, fetchWorkspaceCalendar, fetchWorkspaceReport, fetchWorkspaceSnapshot } from "./desktopWorkspaceApi";

beforeEach(() => rpc.mockReset());
describe("Server-checked desktop actions", () => {
  it("uses the server access level rather than a local plan", async () => {
    rpc.mockResolvedValue({ data: { access: "free", listings: [], requests: [] }, error: null });
    expect((await fetchWorkspaceSnapshot("agency")).access).toBe("free");
    expect(rpc).toHaveBeenCalledWith("desktop_workspace_snapshot", { _role: "agency" });
  });
  it("does not substitute local calendar data when the server denies access", async () => {
    rpc.mockResolvedValue({ data: null, error: { code: "42501", message: "WORKSPACE_PLAN_REQUIRED" } });
    await expect(fetchWorkspaceCalendar("agency")).rejects.toMatchObject({ code: "42501" });
  });
  it("checks top-tier permission again for every CSV download", async () => {
    rpc.mockResolvedValue({ data: [], error: null });
    await fetchWorkspaceReport("agency", "30", undefined, true);
    expect(rpc).toHaveBeenCalledWith("desktop_workspace_report", { _role: "agency", _period: "30", _export: true });
  });
  it("sends comparison selections to the server for advanced access checking", async () => {
    rpc.mockResolvedValue({ data: [], error: null });
    await fetchWorkspaceReport("agency", "7", ["one", "two"]);
    expect(rpc).toHaveBeenCalledWith("desktop_workspace_report", { _role: "agency", _period: "7", _ids: ["one", "two"], _export: false });
  });
  it("does not save or report success when the server denies bulk editing", async () => {
    rpc.mockResolvedValue({ data: null, error: { code: "42501" } });
    await expect(editWorkspaceListings("agency", ["one", "two"], { price_kes: 55000 })).rejects.toMatchObject({ code: "42501" });
    expect(rpc).toHaveBeenCalledWith("desktop_workspace_edit", { _role: "agency", _ids: ["one", "two"], _patch: { price_kes: 55000 } });
  });
  it("preserves a single-listing price edit and user-authored text", async () => {
    rpc.mockResolvedValue({ data: [{ id: "one" }], error: null });
    await editWorkspaceListings("agency", ["one"], { price_kes: 55000, description: "My listing" });
    expect(rpc).toHaveBeenCalledWith("desktop_workspace_edit", { _role: "agency", _ids: ["one"], _patch: { price_kes: 55000, description: "My listing" } });
  });
});