/**
 * Shared TypeScript types for Scheddor schedule management
 * 
 * These types match the existing storage schema and are used across
 * the application for consistency.
 */

/**
 * MeetingTime represents a single time slot when a course meets
 * Format: start_time and end_time are in "HH:MM" (24-hour format)
 */
export type MeetingTime = {
  days: string[] // Array of day abbreviations: ["Mon", "Tues", "Wed", etc.]
  start_time: string // "HH:MM" format (e.g., "09:00", "14:30")
  end_time: string // "HH:MM" format (e.g., "10:30", "16:00")
}

/**
 * Course represents a course or event in the schedule
 * Matches the current storage schema in lib/storage/scheduleStorage.ts
 */
export type Course = {
  id: string
  course_title: string
  color: string
  course_type: string | null
  instructor: string | null
  location: string | null
  meeting_times: MeetingTime[]
}

/**
 * Schedule Generator Types
 * These types are used for the schedule generation engine
 */

/**
 * Section represents a specific section of a course (e.g., "Section 001", "Lab A")
 */
export type Section = {
  sectionId: string // Unique identifier for this section
  crn: string // Course Registration Number
  instructor?: string
  location?: string
  meeting_times: MeetingTime[] // When this section meets
}

/**
 * CourseOption represents a course with multiple section options
 * Used as input to the schedule generator
 */
export type CourseOption = {
  courseId: string // Unique identifier for the course
  title: string // Course title (e.g., "Introduction to Computer Science")
  sections: Section[] // Available sections for this course
}

/**
 * ScheduleResult represents a generated schedule option
 * Returned by the schedule generator
 */
export type ScheduleResult = {
  selectedSections: Section[] // The sections chosen for this schedule
  score: number // Optimization score (higher = better)
  reasons: string[] // Human-readable reasons for this score (e.g., ["No conflicts", "Preferred instructor"])
}

