// A private notebook for homes someone went to see, as on the website: kept on this phone and never sent to the lister.
export type Mark = "good" | "concern" | "unchecked";

export const viewingChecks = [
  { id: "water", label: "Water" },
  { id: "power", label: "Electricity" },
  { id: "security", label: "Security" },
  { id: "network", label: "Phone network" },
  { id: "noise", label: "Noise" },
  { id: "condition", label: "Condition of the house" },
  { id: "access", label: "Road and transport" },
] as const;

export interface ViewingNote {
  /** The booking this note belongs to. */
  id: string;
  title: string;
  place: string;
  date: string;
  checks: Record<string, Mark>;
  notes: string;
}

export function nextMark(mark: Mark | undefined): Mark {
  return mark === "good" ? "concern" : mark === "concern" ? "unchecked" : "good";
}

export function markLabel(mark: Mark | undefined): string {
  return mark === "good" ? "Good" : mark === "concern" ? "Concern" : "Not checked";
}

/** "3 good · 1 concern", or null while nothing has been checked. */
export function noteSummary(note: Pick<ViewingNote, "checks">): string | null {
  const marks = Object.values(note.checks);
  const good = marks.filter((mark) => mark === "good").length;
  const concern = marks.filter((mark) => mark === "concern").length;
  if (good + concern === 0) return null;
  return [good ? `${good} good` : null, concern ? `${concern} ${concern === 1 ? "concern" : "concerns"}` : null].filter(Boolean).join(" · ");
}

export function isEmptyNote(note: Pick<ViewingNote, "checks" | "notes">): boolean {
  return note.notes.trim() === "" && noteSummary(note) === null;
}
