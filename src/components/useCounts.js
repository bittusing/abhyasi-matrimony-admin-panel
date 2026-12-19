import { useEffect, useState } from "react";
import { admin } from "../api";

// Shared by the menu, the header and the dashboard; refreshed every minute while the panel is open.
let counts = { pendingMembers: 0, pendingStories: 0, openReports: 0 };
const listeners = new Set();
let timer = null;

export async function refreshCounts() {
  try {
    // Each count on its own: one that fails keeps its last number, the others still update
    const [members, stories, reports] = await Promise.allSettled([
      admin.get("members", { status: "pending", limit: 1 }),
      admin.get("successStories", { status: "pending", limit: 1 }),
      admin.get("reports", { status: "open", limit: 1 }),
    ]);
    const total = (answer, last) => (answer.status === "fulfilled" ? answer.value.total || 0 : last);
    const openReports = reports.status === "fulfilled" ? (reports.value.counts?.open ?? reports.value.total) || 0 : counts.openReports;
    counts = { pendingMembers: total(members, counts.pendingMembers), pendingStories: total(stories, counts.pendingStories), openReports };
    listeners.forEach((listener) => listener(counts));
  } catch {
    // The badges keep their last numbers
  }
}

/** How many profiles, success stories and member reports wait for an admin. */
export default function useCounts() {
  const [value, setValue] = useState(counts);
  useEffect(() => {
    listeners.add(setValue);
    if (!timer) {
      refreshCounts();
      timer = setInterval(refreshCounts, 60000);
    }
    return () => {
      listeners.delete(setValue);
      if (!listeners.size) {
        clearInterval(timer);
        timer = null;
      }
    };
  }, []);
  return value;
}
