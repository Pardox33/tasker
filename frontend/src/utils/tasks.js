// ---------- Priority sorting ----------
const PRIORITY_ORDER = { low: 1, medium: 2, high: 3, critical: 4 };

export function sortTasks(tasks, by) {
    if (by === "priority") {
        return [...tasks].sort(
            (a, b) =>
                (PRIORITY_ORDER[b.priority?.toLowerCase()] || 0) -
                (PRIORITY_ORDER[a.priority?.toLowerCase()] || 0),
        );
    }
    if (by === "deadline") {
        return [...tasks].sort((a, b) => {
            // tasks without a deadline go last
            if (!a.deadline && !b.deadline) return 0;
            if (!a.deadline) return 1;
            if (!b.deadline) return -1;
            return a.deadline.localeCompare(b.deadline); // yyyy-mm-dd
        });
    }
    return tasks;
}

// ---------- Overdue indicator ----------
const DONE_NAMES = ["done", "terminé", "termine", "finished", "completed"];

// A task in a "Done" column is never shown as late
export const isDoneColumn = (title = "") =>
    DONE_NAMES.includes(title.trim().toLowerCase());

// number of days between today and the deadline (negative = late)
export function daysUntil(deadline) {
    if (!deadline) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = new Date(deadline + "T00:00:00");
    return Math.round((due - today) / 86400000);
}

// returns "overdue", "soon" (within 2 days) or null
export function getDeadlineStatus(deadline, isDone = false) {
    if (isDone) return null;
    const days = daysUntil(deadline);
    if (days === null) return null;
    if (days < 0) return "overdue";
    if (days <= 2) return "soon";
    return null;
}

// ---------- Labels ----------
export const LABEL_COLORS = [
    "#e03131",
    "#f08c00",
    "#2f9e44",
    "#1971c2",
    "#7048e8",
    "#c2255c",
];
