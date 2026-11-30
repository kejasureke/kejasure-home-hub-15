import { describe, expect, it, vi } from "vitest";
import { removeAccountData } from "../../supabase/functions/delete-account/cleanup";

function fixture(failTable?: string) {
  const calls: { table: string; operation: string; column?: string; value?: unknown }[] = [];
  const from = (table: string) => {
    let operation = "select";
    const chain: any = {
      select: () => { operation = "select"; return chain; },
      delete: () => { operation = "delete"; return chain; },
      eq: (column: string, value: unknown) => { calls.push({ table, operation, column, value }); return chain; },
      in: (column: string, value: unknown) => { calls.push({ table, operation, column, value }); return chain; },
      or: (value: string) => { calls.push({ table, operation, value }); return chain; },
      then: (resolve: (value: unknown) => void) => resolve({ data: [], error: table === failTable ? { message: "denied" } : null }),
    };
    return chain;
  };
  let files = [{ id: "file", name: "photo.jpg" }];
  const remove = vi.fn(async () => { files = []; return { data: [], error: null }; });
  const admin = { from, storage: { listBuckets: async () => ({ data: [{ id: "avatars" }], error: null }), from: () => ({ list: async () => ({ data: files, error: null }), remove }) } };
  return { admin, calls, remove };
}

describe("associated account data deletion", () => {
  it("removes uploaded bytes and personal messages, saved searches, identity records and profile for the verified account", async () => {
    const { admin, calls, remove } = fixture();
    await removeAccountData(admin, "account-id", "+12025550199");
    expect(remove).toHaveBeenCalledWith(["account-id/photo.jpg"]);
    for (const [table, column] of [["messages", "sender_id"], ["saved_searches", "user_id"], ["kyc_submissions", "user_id"], ["profiles", "id"]]) {
      expect(calls).toContainEqual({ table, operation: "delete", column, value: "account-id" });
    }
  });
  it("fails instead of reporting success when associated data cannot be removed", async () => {
    const { admin, calls } = fixture("messages");
    await expect(removeAccountData(admin, "account-id")).rejects.toThrow("Account data removal failed");
    expect(calls.some(call => call.table === "profiles" && call.operation === "delete")).toBe(false);
  });
  it("preserves separately retained purchase records", async () => {
    const { admin, calls } = fixture();
    await removeAccountData(admin, "account-id");
    expect(calls.filter(call => ["subscriptions", "boost_purchases", "mpesa_payments", "store_events"].includes(call.table))).toEqual([]);
  });
});