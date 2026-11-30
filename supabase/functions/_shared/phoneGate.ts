// Server-side phone gate: only Kenyan MOBILE numbers may receive an OTP.
//
// Why: rental-marketplace abuse starts with throwaway numbers. Consumer VoIP
// apps (TextNow, Dingtone, Hushed, 2ndLine, SOS...) hand out +1 / +44 numbers,
// and fixed lines, wireless-local-loop and premium ranges never belong to a
// real tenant or caretaker. Rejecting them here — before a code is issued —
// costs nothing and removes that whole class of signups.
//
// What this cannot do: a number that was ported into an internet-telephony
// (VoIP) service while keeping a Kenyan mobile prefix still looks mobile here.
// Catching that needs a live carrier / line-type lookup (see VOIP_NOTE below).
//
// Source of the patterns: Google libphonenumber metadata for country KE (+254),
// the same metadata public Kenya prefix tables are generated from.
// Kenya's metadata assigns no VOIP-typed range, so "mobile" is the strictest
// line type the metadata can prove.
//
// Refresh the patterns when a new range is assigned (metadata.max.json, KE):
//   node -e "const m=require('libphonenumber-js/metadata.max.json').countries.KE;console.log(m[11][1])"
// That prints [mobilePattern, lengths]; the pattern below is its first element.

/**
 * Kenyan mobile national numbers (9 digits, trunk prefix 0 already removed):
 *   1 0[0-8] x | 1[18]xx | 12[014]x | 13[05-9]x | 14[0-6]x   (0100-0108, 0110-0119,
 *                                                            0120/0121/0124, 0130+0135-0139,
 *                                                            0140-0146)
 *   7 xxx                                                   (every 07xx range)
 * Anything else in +254 — 020/040/05x/06x fixed lines, 0800 toll-free,
 * 0900 premium rate, unassigned space — is rejected.
 */
const KE_MOBILE_NATIONAL = /^(?:1(?:0[0-8]|[18]\d|2[014]|3[05-9]|4[0-6])|7\d\d)\d{6}$/;

const KE_COUNTRY_CODE = "254";
const NATIONAL_LENGTH = 9;

export type PhoneGateCode = "invalid_format" | "not_kenyan" | "not_mobile";

/**
 * `ok` is a plain boolean on purpose: this project type-checks with
 * strictNullChecks off, where `ok: true` / `ok: false` literal discriminants
 * do not narrow, so callers read `code` / `message` off the same shape.
 */
export type PhoneGateResult = {
  ok: boolean;
  /** Normalised E.164 number when the check passed. */
  e164?: string;
  /** Why the number was refused. */
  code?: PhoneGateCode;
  /** Person-facing explanation; safe to show as-is. */
  message?: string;
};

/** Digits only, with the trunk prefix removed: "0712345678" -> "712345678". */
const kenyanNationalDigits = (raw: string): string | null => {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("0") && digits.length === NATIONAL_LENGTH + 1) {
    return digits.slice(1);
  }
  if (digits.length === NATIONAL_LENGTH) return digits;
  return null;
};

/** True when the 9-digit national number sits in a Kenyan mobile range. */
export const isKenyanMobileNational = (nationalDigits: string): boolean =>
  /^\d{9}$/.test(nationalDigits) && KE_MOBILE_NATIONAL.test(nationalDigits);

/**
 * Accepts an E.164 number and returns the normalised form, or a reason it is
 * not allowed to receive a code. Also tolerates the two local Kenyan spellings
 * (07xx xxx xxx / 7xx xxx xxx) so a mistyped paste does not dead-end the user.
 */
export function gatePhone(input: unknown): PhoneGateResult {
  const raw = typeof input === "string" ? input.trim() : "";
  if (!raw) {
    return {
      ok: false,
      code: "invalid_format",
      message: "Enter a phone number.",
    };
  }

  const digits = raw.replace(/\D/g, "");

  // Local Kenyan spellings, normalised to +254.
  const local = kenyanNationalDigits(raw);
  if (local && !raw.startsWith("+")) {
    return gatePhone(`+${KE_COUNTRY_CODE}${local}`);
  }

  if (!raw.startsWith("+") || !/^\+\d{8,15}$/.test(raw)) {
    return {
      ok: false,
      code: "invalid_format",
      message: "Invalid phone format. Use E.164 (e.g. +254712345678).",
    };
  }

  if (!digits.startsWith(KE_COUNTRY_CODE)) {
    return {
      ok: false,
      code: "not_kenyan",
      message:
        "KejaSure only works with Kenyan phone numbers. Check the country code and try again.",
    };
  }

  const national = digits.slice(KE_COUNTRY_CODE.length);
  if (!isKenyanMobileNational(national)) {
    return {
      ok: false,
      code: "not_mobile",
      message:
        "This isn't a Kenyan mobile number. Landline, workline and internet-call numbers can't be used — enter the mobile number you receive SMS on.",
    };
  }

  return { ok: true, e164: `+${digits}` };
}

// VOIP_NOTE: to reject Kenyan numbers that were ported into an internet-
// telephony service, call a carrier / line-type lookup (e.g. numlookupapi,
// Twilio Lookup "line_type_int", Vonage Number Insights) from otp-send and
// reject line types other than "mobile", caching the verdict per number.
