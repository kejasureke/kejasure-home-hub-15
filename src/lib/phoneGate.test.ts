import { describe, expect, it } from "vitest";
import {
  gatePhone,
  isKenyanMobileNational,
} from "../../supabase/functions/_shared/phoneGate";

describe("phone gate: only Kenyan mobile numbers get a code", () => {
  it("accepts every Kenyan mobile range", () => {
    for (const phone of [
      "+254712345678", // Safaricom 0712
      "+254722345678", // Safaricom 0722
      "+254700345678", // Safaricom 0700
      "+254733345678", // Airtel 0733
      "+254745345678", // Telkom 0745
      "+254797345678", // Equitel 0797
      "+254110345678", // Safaricom 0110
      "+254100345678", // Airtel 0100
      "+254120345678", // Telkom 0120
      "+254124345678", // Finserve 0124
      "+254130345678", // NRG 0130
      "+254140345678", // 0140
      "+254744345678", // Homeland Media 0744
      "+254747345678", // JTL 0747
    ]) {
      const result = gatePhone(phone);
      expect(result.ok, `${phone} should be accepted`).toBe(true);
      if (result.ok) expect(result.e164).toBe(phone);
    }
  });

  it("rejects Kenyan landline, workline, toll-free and premium ranges", () => {
    for (const phone of [
      "+25420345678", // 020 Nairobi landline
      "+25440345678", // 040 Mombasa landline
      "+25451345678", // 051 wireless local loop
      "+254600345678", // 060 fixed wireless
      "+254800345678", // 0800 toll-free
      "+254900345678", // 0900 premium rate
      "+254109345678", // 0109 unassigned
      "+254122345678", // 0122 unassigned
    ]) {
      const result = gatePhone(phone);
      expect(result.ok, `${phone} should be rejected`).toBe(false);
      if (!result.ok) expect(result.code).toBe("not_mobile");
    }
  });

  it("rejects foreign numbers, which is where VoIP apps hand out numbers", () => {
    for (const phone of [
      "+16284361234", // US number (TextNow / Dingtone / Hushed territory)
      "+15551234567",
      "+441234567890", // UK
      "+256712345678", // Uganda
      "+254712345678".replace("+254", "+255"), // Tanzania
    ]) {
      const result = gatePhone(phone);
      expect(result.ok, `${phone} should be rejected`).toBe(false);
      if (!result.ok) expect(result.code).toBe("not_kenyan");
    }
  });

  it("rejects malformed and wrong-length numbers", () => {
    expect(gatePhone("").ok).toBe(false);
    expect(gatePhone(undefined).ok).toBe(false);
    expect(gatePhone("not a phone").ok).toBe(false);
    expect(gatePhone("+25471234").ok).toBe(false);
    expect(gatePhone("+2540712345678").ok).toBe(false);
    expect(gatePhone("+2541111111111").ok).toBe(false);
    expect(gatePhone("254712345678").ok).toBe(false);
  });

  it("normalises the local Kenyan spellings", () => {
    const withTrunk = gatePhone("0712345678");
    expect(withTrunk.ok).toBe(true);
    if (withTrunk.ok) expect(withTrunk.e164).toBe("+254712345678");

    const withoutTrunk = gatePhone("712345678");
    expect(withoutTrunk.ok).toBe(true);
    if (withoutTrunk.ok) expect(withoutTrunk.e164).toBe("+254712345678");
  });

  it("keeps the mobile-range rule honest on edge cases", () => {
    expect(isKenyanMobileNational("712345678")).toBe(true);
    expect(isKenyanMobileNational("109345678")).toBe(false); // 0109 unassigned
    expect(isKenyanMobileNational("122345678")).toBe(false); // 0122 unassigned
    expect(isKenyanMobileNational("203456789")).toBe(false); // landline
    expect(isKenyanMobileNational("71234567")).toBe(false); // 8 digits
  });
});
