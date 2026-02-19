import type { ScheduleResult, Preferences } from "@/lib/schedule-generator/types"

const STORAGE_KEY = "scheddor_generated_schedules_v1"

export interface GeneratedScheduleEntry {
  id: string
  createdAt: string
  name: string
  preferences: Preferences
  results: ScheduleResult[]
}

/**
 * Check if localStorage is available (client-side only)
 */
function isLocalStorageAvailable(): boolean {
  if (typeof window === "undefined") return false
  try {
    const test = "__localStorage_test__"
    localStorage.setItem(test, test)
    localStorage.removeItem(test)
    return true
  } catch {
    return false
  }
}

/**
 * Load all generated schedule entries from localStorage
 */
export function getGeneratedSchedules(): GeneratedScheduleEntry[] {
  if (!isLocalStorageAvailable()) return []
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (!stored) return []
    const parsed = JSON.parse(stored)
    return Array.isArray(parsed) ? parsed : []
  } catch (error) {
    console.error("[GeneratedSchedules] Failed to load:", error)
    return []
  }
}

/**
 * Save a new generated schedule entry
 */
export function saveGeneratedSchedule(
  preferences: Preferences,
  results: ScheduleResult[]
): GeneratedScheduleEntry {
  const entries = getGeneratedSchedules()
  const now = new Date()
  const name = `Generated ${now.toISOString().split("T")[0]} ${now.toTimeString().split(" ")[0].slice(0, 5)}`
  
  const newEntry: GeneratedScheduleEntry = {
    id: `gen_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    createdAt: now.toISOString(),
    name,
    preferences,
    results,
  }

  entries.push(newEntry)

  if (isLocalStorageAvailable()) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(entries))
    } catch (error) {
      console.error("[GeneratedSchedules] Failed to save:", error)
    }
  }

  return newEntry
}

/**
 * Delete a generated schedule entry by ID
 */
export function deleteGeneratedSchedule(id: string): boolean {
  const entries = getGeneratedSchedules()
  const filtered = entries.filter((e) => e.id !== id)

  if (filtered.length === entries.length) return false // Not found

  if (isLocalStorageAvailable()) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered))
      return true
    } catch (error) {
      console.error("[GeneratedSchedules] Failed to delete:", error)
      return false
    }
  }
  return false
}

/**
 * Clear all generated schedule entries
 */
export function clearAllGeneratedSchedules(): void {
  if (isLocalStorageAvailable()) {
    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch (error) {
      console.error("[GeneratedSchedules] Failed to clear:", error)
    }
  }
}

