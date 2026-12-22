// The website's verification wording: individuals verify an ID, agencies a business document.
export type VerifyKind = "id" | "business";
export type DocumentType = "national_id" | "passport" | "business_cert" | "cr12";

export const documentsFor: Record<VerifyKind, { type: DocumentType; label: string; desc: string }[]> = {
  id: [
    { type: "national_id", label: "National ID", desc: "Kenyan National ID card" },
    { type: "passport", label: "Passport", desc: "Valid Kenyan passport" },
  ],
  business: [
    { type: "business_cert", label: "Business Certificate", desc: "Certificate of incorporation" },
    { type: "cr12", label: "CR12 Form", desc: "Company directors form" },
  ],
};

/** An agency verifies as a business; every other provider with an ID. */
export function kindForMode(mode: string): VerifyKind {
  return mode === "agency" ? "business" : "id";
}

export const selfieTips = ["Look directly at the camera", "Ensure even lighting on your face", "Remove glasses, hats, or face coverings", "Keep a neutral expression"];

export interface Draft {
  kind: VerifyKind;
  document: DocumentType | null;
  firstName: string;
  lastName: string;
  idNumber: string;
  front: boolean;
  back: boolean;
  selfie: boolean;
}

/** What is still missing before the documents can be sent, in the person's words; null when ready. */
export function missingStep(draft: Draft): string | null {
  if (!draft.document) return "Choose a document.";
  if (draft.firstName.trim() === "" || draft.lastName.trim() === "") return "Enter your first and last name as on the document.";
  if (draft.kind === "id" && draft.idNumber.trim().length < 4) return "Enter the number on your ID.";
  if (!draft.front) return draft.kind === "business" ? "Take a photo of the document." : "Take a photo of the front of your ID.";
  if (draft.document === "national_id" && !draft.back) return "Take a photo of the back of your ID.";
  if (!draft.selfie) return "Take a selfie.";
  return null;
}

export interface CheckLike {
  tier: string;
  status: string;
  reason: string | null;
}

/** The line shown for the newest check of this kind. */
export function statusLine(kind: VerifyKind, verified: boolean, checks: readonly CheckLike[]): { tone: "done" | "waiting" | "failed" | "none"; text: string } {
  if (verified) return { tone: "done", text: kind === "business" ? "Business Verified" : "ID Verified" };
  const latest = checks.find((check) => check.tier === kind);
  if (!latest) return { tone: "none", text: "Not verified yet" };
  if (latest.status === "pending") return { tone: "waiting", text: "Your documents are under review. No identity badge is granted until approval." };
  if (latest.status === "rejected") return { tone: "failed", text: latest.reason ?? "We couldn't verify your details. Please check them and try again." };
  return { tone: "none", text: "Not verified yet" };
}
