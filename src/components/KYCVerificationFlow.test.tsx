import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import KYCVerificationFlow from "./KYCVerificationFlow";
import AIPhotoVerification from "./AIPhotoVerification";

const mocks = vi.hoisted(() => ({ submit: vi.fn(), poll: vi.fn(), liveness: vi.fn(), cancelledCapture: false }));
vi.mock("@/lib/kyc/smileid", () => ({ submitSmileIdJob: mocks.submit, waitForVerdict: mocks.poll }));
vi.mock("@/lib/despia", () => ({ haptic: vi.fn(), openCamera: (callback: (file: File | null) => void) => callback(mocks.cancelledCapture ? null : new File(["test image"], "test.jpg", { type: "image/jpeg" })) }));
vi.mock("@/lib/trust", () => ({ markLivenessChecked: mocks.liveness, setRegistrationType: vi.fn() }));

beforeEach(() => { localStorage.clear(); vi.clearAllMocks(); mocks.cancelledCapture = false; });
afterEach(cleanup);

async function submit(onClose: (completed?: boolean) => void) {
  render(<KYCVerificationFlow activeRole="landlord" onClose={onClose} />);
  fireEvent.click(screen.getByText("Individual"));
  fireEvent.click(screen.getByText("Passport"));
  fireEvent.click(screen.getByText("Front Side"));
  fireEvent.change(screen.getByPlaceholderText("AK1234567"), { target: { value: "AK1234567" } });
  fireEvent.click(screen.getByText("Continue to Selfie"));
  fireEvent.click(screen.getByText("Tap to Capture"));
  fireEvent.click(screen.getByText("Submit for Verification"));
  await waitFor(() => expect(mocks.submit).toHaveBeenCalledWith(expect.objectContaining({ check: "biometric_kyc", selfie: expect.any(File) })));
}

describe("identity approval requires a real review verdict", () => {
  it("cannot submit identity verification when the camera returns no photo", () => {
    mocks.cancelledCapture = true;
    render(<KYCVerificationFlow activeRole="landlord" onClose={vi.fn()} />);
    fireEvent.click(screen.getByText("Individual"));
    fireEvent.click(screen.getByText("Passport"));
    fireEvent.click(screen.getByText("Front Side"));
    fireEvent.change(screen.getByPlaceholderText("AK1234567"), { target: { value: "AK1234567" } });
    fireEvent.click(screen.getByText("Continue to Selfie"));
    expect(mocks.submit).not.toHaveBeenCalled();
    expect(localStorage.getItem("kejasure_kyc_status_landlord")).toBeNull();
  });

  it("never generates an identity approval or score from a captured selfie", async () => {
    vi.useFakeTimers();
    const onComplete = vi.fn();
    render(<AIPhotoVerification mode="identity" onComplete={onComplete} />);
    await act(async () => { vi.advanceTimersByTime(30_000); });
    expect(onComplete).not.toHaveBeenCalled();
    expect(localStorage.getItem("kejasure_kyc_status")).toBeNull();
    vi.useRealTimers();
  });

  it("keeps a pending submission unverified and closes without completing KYC", async () => {
    mocks.submit.mockResolvedValue({ submissionId: "pending-job", status: "pending", sync: false });
    mocks.poll.mockResolvedValue({ status: "pending" });
    const onClose = vi.fn();
    await submit(onClose);
    fireEvent.click(await screen.findByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalledWith(false);
    expect(localStorage.getItem("kejasure_kyc_status_landlord")).toBeNull();
    expect(mocks.liveness).not.toHaveBeenCalled();
  });

  it("marks KYC complete only after the server returns approved", async () => {
    mocks.submit.mockResolvedValue({ submissionId: "approved-job", status: "pending", sync: false });
    mocks.poll.mockResolvedValue({ status: "approved" });
    const onClose = vi.fn();
    await submit(onClose);
    fireEvent.click(await screen.findByRole("button", { name: "Done" }));
    expect(onClose).toHaveBeenCalledWith(true);
    expect(localStorage.getItem("kejasure_kyc_status_landlord")).toBe("verified");
    expect(mocks.liveness).toHaveBeenCalledWith("landlord");
  });

  it("does not grant verification for a rejected submission", async () => {
    mocks.submit.mockResolvedValue({ submissionId: "rejected-job", status: "pending", sync: false });
    mocks.poll.mockResolvedValue({ status: "rejected", reason: "Face mismatch" });
    await submit(vi.fn());
    await screen.findByRole("button", { name: "Try Again" });
    expect(localStorage.getItem("kejasure_kyc_status_landlord")).toBeNull();
    expect(mocks.liveness).not.toHaveBeenCalled();
  });
});