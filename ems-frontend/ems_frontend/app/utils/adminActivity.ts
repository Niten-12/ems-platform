import { Activity } from "../components/shared/types";

const STORAGE_KEY = "admin_activities";

export function loadAdminActivities(): Activity[] {
  const savedActivities = localStorage.getItem(STORAGE_KEY);
  if (!savedActivities) {
    return [];
  }

  try {
    return JSON.parse(savedActivities).map((entry: Activity) => ({
      ...entry,
      timestamp: new Date(entry.timestamp),
    }));
  } catch {
    localStorage.removeItem(STORAGE_KEY);
    return [];
  }
}

export function saveAdminActivities(entries: Activity[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
}
