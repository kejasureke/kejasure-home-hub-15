import { invokeAppService } from "@/lib/appServices";
import { supabase } from "@/integrations/supabase/client";

export type SmileCheck = "biometric_kyc" | "doc_verification" | "enhanced_kyc";
export type KycVerdict = "approved" | "rejected" | "pending";

export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = String(reader.result ?? "");
      resolve(res.includes(",") ? res.split(",")[1] ?? "" : res);
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export interface SmileSubmitInput {
  check: SmileCheck;
  idType: string;
  idNumber?: (string) | undefined;
  firstName?: (string) | undefined;
  lastName?: (string) | undefined;
  dob?: (string) | undefined;
  selfie?: (File | null) | undefined;
  idPhoto?: (File | null) | undefined;
  idPhotoBack?: (File | null) | undefined;
  businessDocs?: (File | null | undefined)[] | undefined;
}

export interface SmileSubmitResult {
  submissionId: string;
  status: KycVerdict;
  sync: boolean;
}

export async function submitSmileIdJob(input: SmileSubmitInput): Promise<SmileSubmitResult> {
  const enc = async (f?: File | null) => (f ? await fileToBase64(f) : undefined);

  const body = {
    check: input.check,
    id_type: input.idType,
    id_number: input.idNumber,
    first_name: input.firstName,
    last_name: input.lastName,
    dob: input.dob,
    selfie: await enc(input.selfie),
    id_photo: await enc(input.idPhoto),
    id_photo_back: await enc(input.idPhotoBack),
    business_docs: input.businessDocs
      ? (await Promise.all(input.businessDocs.map(enc))).filter(Boolean)
      : undefined,
  };

  const { data, error } = await invokeAppService("smileid-submit", { body });
  if (error) throw new Error(error.message || "Verification request failed");
  if (!data) throw new Error("Empty verification response");
  if (data?.["error"]) throw new Error(typeof data["error"] === "string" ? data["error"] : "Invalid submission");

  return {
    submissionId: data["submission_id"],
    status: (data["status"] ?? "pending") as KycVerdict,
    sync: Boolean(data["sync"]),
  };
}

/** Poll the submission until Smile ID's callback lands (or we time out). */
export async function waitForVerdict(
  submissionId: string,
  { timeoutMs = 90_000, intervalMs = 3000 }: { timeoutMs?: (number) | undefined; intervalMs?: (number) | undefined } = {},
): Promise<{ status: KycVerdict; reason?: (string | null) | undefined }> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const { data } = await supabase
      .from("kyc_submissions")
      .select("status, rejection_reason")
      .eq("id", submissionId)
      .maybeSingle();
    if (data && data.status !== "pending") {
      return { status: data.status as KycVerdict, reason: data.rejection_reason };
    }
    await new Promise((r) => setTimeout(r, intervalMs));
  }
  return { status: "pending" };
}
