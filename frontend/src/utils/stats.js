// The statistics are now computed by the backend (GET /api/dashboard).
// Only the text of the deadlines is built here.
export function describeDays(days) {
    if (days === 0) return "Today";
    if (days === 1) return "Tomorrow";
    if (days > 1) return `In ${days} days`;
    return `${-days} day${days === -1 ? "" : "s"} late`;
}
