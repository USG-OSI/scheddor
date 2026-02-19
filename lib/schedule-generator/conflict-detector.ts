import type { Section, MeetingTime } from "./types"
import { toMinutes, overlaps } from "@/lib/utils/time"

/**
 * Normalize day abbreviations to standard format
 * Handles variants like "Tues" -> "Tue", "Thurs" -> "Thu"
 */
const DAY_NORMALIZATION: Record<string, string> = {
  Mon: "Mon",
  Monday: "Mon",
  Tue: "Tue",
  Tues: "Tue",
  Tuesday: "Tue",
  Wed: "Wed",
  Wednesday: "Wed",
  Thu: "Thu",
  Thurs: "Thu",
  Thursday: "Thu",
  Fri: "Fri",
  Friday: "Fri",
  Sat: "Sat",
  Saturday: "Sat",
  Sun: "Sun",
  Sunday: "Sun",
}

/**
 * Normalize a day string to standard format
 */
function normalizeDay(day: string): string {
  const normalized = DAY_NORMALIZATION[day]
  return normalized || day
}

/**
 * Convert minutes since midnight to "HH:MM" format
 */
function minutesToTime(minutes: number): string {
  const hours = Math.floor(minutes / 60) % 24
  const mins = minutes % 60
  return `${hours.toString().padStart(2, "0")}:${mins.toString().padStart(2, "0")}`
}

/**
 * Check if two meeting times conflict (share at least one day AND time ranges overlap)
 * 
 * Enforces a 15-minute break between classes. Each meeting is treated as ending
 * 15 minutes later for conflict purposes (effectiveEnd = end + 15min).
 * 
 * Examples (same day):
 * - 11:30-12:45 and 12:45-14:00 => CONFLICT (12:45 + 15min = 13:00, overlaps with 12:45)
 * - 11:30-12:45 and 13:00-14:15 => OK (12:45 + 15min = 13:00, no overlap with 13:00)
 */
export function meetingTimesConflict(mt1: MeetingTime, mt2: MeetingTime): boolean {
  // Normalize day arrays
  const days1 = mt1.days.map(normalizeDay)
  const days2 = mt2.days.map(normalizeDay)

  // Check if they share at least one day
  const sharedDays = days1.filter((day) => days2.includes(day))
  if (sharedDays.length === 0) {
    return false // No shared days = no conflict
  }

  // Add 15-minute buffer to each meeting's end time
  const mt1EndMinutes = toMinutes(mt1.end_time) + 15
  const mt2EndMinutes = toMinutes(mt2.end_time) + 15
  const mt1EffectiveEnd = minutesToTime(mt1EndMinutes)
  const mt2EffectiveEnd = minutesToTime(mt2EndMinutes)

  // Check if time ranges overlap (with 15-minute buffer)
  return overlaps(mt1.start_time, mt1EffectiveEnd, mt2.start_time, mt2EffectiveEnd)
}

/**
 * Check if two sections conflict (any meeting time overlaps)
 */
export function sectionsConflict(section1: Section, section2: Section): boolean {
  for (const mt1 of section1.meeting_times) {
    for (const mt2 of section2.meeting_times) {
      if (meetingTimesConflict(mt1, mt2)) {
        return true
      }
    }
  }
  return false
}

/**
 * Check if a section conflicts with any section in a list
 */
export function sectionConflictsWithList(
  section: Section,
  existingSections: Section[]
): boolean {
  return existingSections.some((existing) => sectionsConflict(section, existing))
}

