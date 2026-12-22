// The website's move-in checklist: six jobs for a new home, each matched to a kind of service provider.
export const moveInItems = [
  { id: "movers", title: "Hire Movers", description: "Professional moving service for furniture & boxes", category: "Moving", cost: "KES 5,000 - 15,000", service: "Movers" },
  { id: "cleaning", title: "Deep Clean", description: "Pre-move-in deep cleaning of the entire property", category: "Cleaning", cost: "KES 2,500 - 5,000", service: "Cleaners" },
  { id: "internet", title: "Internet Installation", description: "Set up fiber or WiFi connection", category: "Utilities", cost: "KES 3,000 - 8,000", service: "Internet Installers" },
  { id: "locks", title: "Change Locks", description: "Replace door locks for security", category: "Security", cost: "KES 1,500 - 4,000", service: "Security" },
  { id: "plumbing", title: "Plumbing Check", description: "Inspect pipes, taps, and drainage", category: "Maintenance", cost: "KES 1,000 - 3,000", service: "Plumbers" },
  { id: "electrical", title: "Electrical Check", description: "Inspect wiring, sockets, and switches", category: "Maintenance", cost: "KES 1,500 - 3,000", service: "Electricians" },
] as const;

export function moveInProgress(done: readonly string[]): { completed: number; total: number; share: number } {
  const completed = moveInItems.filter((item) => done.includes(item.id)).length;
  return { completed, total: moveInItems.length, share: completed / moveInItems.length };
}

export function toggleDone(done: readonly string[], id: string): string[] {
  return done.includes(id) ? done.filter((value) => value !== id) : [...done, id];
}
