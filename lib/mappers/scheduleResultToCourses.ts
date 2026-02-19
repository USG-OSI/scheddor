/**
 * Convert ScheduleResult to Course[] format for localStorage storage
 * 
 * IMPORTANT: Normalizes day abbreviations to match calendar grid expectations:
 * - Calendar expects: "Mon", "Tues", "Wed", "Thurs", "Fri", "Sat", "Sun"
 * - Generator uses: "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"
 * This mapper converts "Tue" -> "Tues" and "Thu" -> "Thurs"
 */

import type { ScheduleResult, Section } from "@/lib/types/schedule"
import type { Course } from "@/components/schedule-planner"

/**
 * Normalize day abbreviations to match calendar grid expectations
 * Calendar grid DAY_SHORT_MAP expects: "Mon", "Tues", "Wed", "Thurs", "Fri", "Sat", "Sun"
 */

/**
 * Normalize day abbreviations to match calendar grid expectations
 * Calendar grid DAY_SHORT_MAP expects: "Mon", "Tues", "Wed", "Thurs", "Fri", "Sat", "Sun"
 */
function normalizeDaysForCalendar(days: string[]): string[] {
  const dayMap: Record<string, string> = {
    // Standard matches
    Mon: "Mon",
    Monday: "Mon",
    monday: "Mon",
    M: "Mon",

    Tue: "Tues",
    Tues: "Tues",
    Tuesday: "Tues",
    tuesday: "Tues",
    T: "Tues",
    Tu: "Tues",

    Wed: "Wed",
    Wednesday: "Wed",
    wednesday: "Wed",
    W: "Wed",

    Thu: "Thurs",
    Thurs: "Thurs",
    Thursday: "Thurs",
    thursday: "Thurs",
    Th: "Thurs",
    R: "Thurs", // Common abbreviation for Thursday

    Fri: "Fri",
    Friday: "Fri",
    friday: "Fri",
    F: "Fri",

    Sat: "Sat",
    Saturday: "Sat",
    saturday: "Sat",
    S: "Sat",

    Sun: "Sun",
    Sunday: "Sun",
    sunday: "Sun",
    U: "Sun", // Sometimes used for Sunday
    Su: "Sun"
  }

  const normalized = days
    .map((day) => dayMap[day] || dayMap[day.trim()] || day) // Try trimmed version too
    .filter((day) => ["Mon", "Tues", "Wed", "Thurs", "Fri", "Sat", "Sun"].includes(day)) // Strict filter
    .filter((day, index, arr) => arr.indexOf(day) === index) // Remove duplicates

  return normalized
}

/**
 * Ensure time is in HH:MM format
 */
function normalizeTime(time: string): string {
  if (!time) return "00:00"
  // Remove seconds if present
  const [h, m] = time.split(":")
  if (!h || !m) return time

  return `${h.padStart(2, "0")}:${m.padStart(2, "0")}`
}

const COLOR_PRESETS = [
  "#CC99CC", // Purple
  "#87CEEB", // Blue
  "#90EE90", // Green
  "#F0E68C", // Yellow
  "#F08080", // Red
  "#FFB347", // Orange
  "#FFB6C1", // Pink
  "#5F9EA0", // Teal
]

/**
 * Generate a deterministic color from a courseId using simple hash
 */
function generateColorFromCourseId(courseId: string): string {
  let hash = 0
  for (let i = 0; i < courseId.length; i++) {
    hash = courseId.charCodeAt(i) + ((hash << 5) - hash)
  }
  hash = Math.abs(hash)
  return COLOR_PRESETS[hash % COLOR_PRESETS.length]
}

/**
 * Group sections by course and create Course objects
 */
export function scheduleResultToCourses(scheduleResult: ScheduleResult): Course[] {
  // Group sections by their course (we need to infer course from section data)
  // Since sections don't have direct course reference, we'll create one course per section
  // and group by combining section properties (instructor + location + similar meeting times)
  // For now, we'll create one Course per section, but with proper grouping logic

  const courses: Course[] = []
  const courseMap = new Map<string, { course: Course; sectionIndices: number[] }>()

  for (let i = 0; i < scheduleResult.selectedSections.length; i++) {
    const section = scheduleResult.selectedSections[i]

    // Handle potential property name mismatch (meeting_times vs meetingTimes)
    const rawMeetingTimes = section.meeting_times || (section as any).meetingTimes || []

    // Try to find a matching course by CRN prefix (first few digits) or create new
    // For simplicity, we'll group sections that share instructor/location as same course
    // This is a heuristic - in real usage, sections should have courseId reference
    const courseKey = section.crn || `section-${i}`

    if (!courseMap.has(courseKey)) {
      // Create new course
      // Extract course title from section metadata if available, otherwise use CRN
      const courseTitle = section.crn ? `Course ${section.crn}` : `Section ${section.sectionId}`
      const courseId = `course-${courseKey}`
      const color = generateColorFromCourseId(courseId)

      const course: Course = {
        id: courseId,
        course_title: courseTitle,
        color,
        course_type: null,
        instructor: section.instructor || null,
        location: section.location || null,
        meeting_times: rawMeetingTimes
          .filter((mt: any) => mt.days && mt.days.length > 0) // Skip invalid meeting times
          .map((mt: any) => ({
            ...mt,
            days: normalizeDaysForCalendar(mt.days),
            start_time: normalizeTime(mt.start_time || mt.startTime),
            end_time: normalizeTime(mt.end_time || mt.endTime),
          })),
      }

      courseMap.set(courseKey, { course, sectionIndices: [i] })
    } else {
      // Add meeting times to existing course
      const existing = courseMap.get(courseKey)!
      const normalizedMeetingTimes = rawMeetingTimes
        .filter((mt: any) => mt.days && mt.days.length > 0) // Skip invalid meeting times
        .map((mt: any) => ({
          ...mt,
          days: normalizeDaysForCalendar(mt.days),
          start_time: normalizeTime(mt.start_time || mt.startTime),
          end_time: normalizeTime(mt.end_time || mt.endTime),
        }))
      existing.course.meeting_times.push(...normalizedMeetingTimes)
      existing.sectionIndices.push(i)
    }
  }

  // Convert map to array
  for (const { course } of courseMap.values()) {
    courses.push(course)
  }

  return courses
}

/**
 * Enhanced version that takes courseOptions to get proper course titles
 */
/**
 * Enhanced version that takes courseOptions to get proper course titles
 */
export function scheduleResultToCoursesWithOptions(
  scheduleResult: ScheduleResult,
  courseOptions: Array<{ courseId: string; title: string; sections: Section[] }>
): Course[] {
  const courses: Course[] = []
  const courseMap = new Map<string, Course>()

  // Create a map of sectionId -> courseOption for quick lookup
  const sectionToCourseMap = new Map<string, { courseId: string; title: string }>()
  for (const option of courseOptions) {
    for (const section of option.sections) {
      sectionToCourseMap.set(section.sectionId, {
        courseId: option.courseId,
        title: option.title,
      })
    }
  }

  for (const section of scheduleResult.selectedSections) {
    const courseInfo = sectionToCourseMap.get(section.sectionId)

    // Handle potential property name mismatch
    const rawMeetingTimes = section.meeting_times || (section as any).meetingTimes || []

    if (courseInfo) {
      const { courseId, title } = courseInfo

      if (!courseMap.has(courseId)) {
        // Create new course
        const color = generateColorFromCourseId(courseId)
        const course: Course = {
          id: courseId,
          course_title: title,
          color,
          course_type: null,
          instructor: section.instructor || null,
          location: section.location || null,
          meeting_times: rawMeetingTimes
            .filter((mt: any) => mt.days && mt.days.length > 0) // Skip invalid meeting times
            .map((mt: any) => ({
              ...mt,
              days: normalizeDaysForCalendar(mt.days),
              start_time: normalizeTime(mt.start_time || mt.startTime),
              end_time: normalizeTime(mt.end_time || mt.endTime),
            })),
        }

        courseMap.set(courseId, course)
      } else {
        // Add meeting times to existing course (same course, different section)
        const course = courseMap.get(courseId)!
        const normalizedMeetingTimes = rawMeetingTimes
          .filter((mt: any) => mt.days && mt.days.length > 0) // Skip invalid meeting times
          .map((mt: any) => ({
            ...mt,
            days: normalizeDaysForCalendar(mt.days),
            start_time: normalizeTime(mt.start_time || mt.startTime),
            end_time: normalizeTime(mt.end_time || mt.endTime),
          }))
        course.meeting_times.push(...normalizedMeetingTimes)
        // Update instructor/location if different (prefer non-null)
        if (!course.instructor && section.instructor) {
          course.instructor = section.instructor
        }
        if (!course.location && section.location) {
          course.location = section.location
        }
      }
    } else {
      // Fallback: create course from section data
      const courseId = `course-${section.sectionId}`
      const color = generateColorFromCourseId(courseId)

      const course: Course = {
        id: courseId,
        course_title: section.crn || `Section ${section.sectionId}`,
        color,
        course_type: null,
        instructor: section.instructor || null,
        location: section.location || null,
        meeting_times: rawMeetingTimes
          .filter((mt: any) => mt.days && mt.days.length > 0) // Skip invalid meeting times
          .map((mt: any) => ({
            ...mt,
            days: normalizeDaysForCalendar(mt.days),
            start_time: normalizeTime(mt.start_time || mt.startTime),
            end_time: normalizeTime(mt.end_time || mt.endTime),
          })),
      }

      courses.push(course)
    }
  }

  // Convert map to array
  for (const course of courseMap.values()) {
    courses.push(course)
  }

  return courses
}

