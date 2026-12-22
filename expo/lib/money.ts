/** KES 85,000 — grouped the way rent is said. */
export function formatKes(amount: number): string {
  return `KES ${Math.round(amount)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ",")}`;
}
