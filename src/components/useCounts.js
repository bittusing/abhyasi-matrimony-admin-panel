import { useEffect, useState } from "react";
import { admin } from "../api";

// Shared by the menu, the header and the dashboard; refreshed every minute while the panel is open.
let counts = { pendingMembers: 0, pendingStories: 0 };
const listeners = new Set();
let timer = null;

export async function refreshCounts() {
  try {
    const [members, stories] = await Promise.all([
      admin.get("members", { status: "pending", limit: 1 }),
      admin.get("successStories", { status: "pending", limit: 1 }),
    ]);
    counts = { pendingMembers: members.total || 0, pendingStories: stories.total || 0 };
    listeners.forEach((listener) => listener(counts));
  } catch {
    // The badges keep their last numbers
  }
}

/** How many profiles and success stories wait for an admin. */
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
