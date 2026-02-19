/**
 * Re-export types from lib/types/schedule.ts for convenience
 */
export type {
  CourseOption,
  Section,
  MeetingTime,
  ScheduleResult,
} from "@/lib/types/schedule"

/**
 * Preferences for schedule scoring
 */
export type Preferences = {
  /** Penalize meetings starting before this time (HH:MM format) */
  noMorningBefore?: string
  /** Bonus if no meetings on this day */
  preferFreeDay?: "Mon" | "Tue" | "Wed" | "Thu" | "Fri" | "Sat" | "Sun"
  /** Penalize idle time gaps within the same day */
  minimizeGaps?: boolean
  /** Bonus if first class starts before 12:00 (morning preference) */
  preferMorning?: boolean
  /** Bonus if first class starts after 11:00 and before 15:00, penalize very early starts */
  preferMidday?: boolean
}

