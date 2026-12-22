import { z } from "zod/v4";

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const Booking = z.object({
  id: z.uuid(),
  /** viewing, short_stay or service. */
  type: z.string(),
  /** requested, accepted, declined, cancelled or completed. */
  status: z.string(),
  listingId: z.uuid(),
  listingTitle: z.string().nullable(),
  estate: z.string().nullable(),
  county: z.string().nullable(),
  image: z.string().nullable(),
  checkIn: z.string().nullable(),
  checkOut: z.string().nullable(),
  guests: z.number().nullable(),
  totalKes: z.number().nullable(),
  /** The viewing time the tenant asked for, such as "9:00 AM". */
  time: z.string().nullable(),
  /** Service requests: where the job is. */
  place: z.string().nullable(),
  /** Why it closed on its own: expired, taken, dates_taken, slot_full or unavailable. */
  closeReason: z.string().nullable(),
  createdAt: z.iso.datetime({ offset: true }),
});

export const NewBooking = z.object({
  listingId: z.uuid(),
  type: z.enum(["viewing", "short_stay", "service"]),
  /** Service requests: where the job is. */
  place: z.string().trim().min(2).max(120).optional(),
  checkIn: day,
  checkOut: day.optional(),
  guests: z.number().int().min(1).max(12).optional(),
  time: z.string().trim().min(4).max(10).optional(),
});

/** "CODE: reason" from a booking rule becomes just the reason. */
export function bookingRuleMessage(raw: string): string {
  const match = /^[A-Z_]+:\s*([\s\S]+)$/.exec(raw);
  return match?.[1] ?? raw;
}

export function nightsBetween(checkIn: string, checkOut: string): number {
  return Math.round((Date.parse(`${checkOut}T00:00:00Z`) - Date.parse(`${checkIn}T00:00:00Z`)) / 86_400_000);
}
