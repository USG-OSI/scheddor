/**
 * Schedule Generator Module
 * 
 * Generates valid course schedules from course options using backtracking
 * and scores them based on user preferences.
 */

export type {
  CourseOption,
  Section,
  MeetingTime,
  ScheduleResult,
  Preferences,
} from "./types"

export {
  meetingTimesConflict,
  sectionsConflict,
  sectionConflictsWithList,
} from "./conflict-detector"

export { calculateScore, createScheduleResult } from "./scoring"

export { generateValidSchedules } from "./optimizer"

import type { CourseOption, ScheduleResult, Preferences } from "./types"
import { generateValidSchedules } from "./optimizer"

/**
 * Generate valid schedules from course options
 * 
 * @param courseOptions - Available courses with their section options
 * @param preferences - Optional scoring preferences
 * @param lockedSections - Optional map of courseId -> sectionId for locked sections
 * @param topN - Number of top schedules to return (default 10)
 * @returns Array of ScheduleResult sorted by score (highest first)
 * 
 * @example
 * ```typescript
 * const options: CourseOption[] = [
 *   {
 *     courseId: "cs101",
 *     title: "Intro to CS",
 *     sections: [
 *       { sectionId: "001", crn: "12345", meeting_times: [...] },
 *       { sectionId: "002", crn: "12346", meeting_times: [...] },
 *     ]
 *   }
 * ]
 * 
 * const schedules = generateSchedules(options, {
 *   preferFreeDay: "Fri",
 *   minimizeGaps: true,
 *   noMorningBefore: "09:00"
 * })
 * ```
 */
export function generateSchedules(
  courseOptions: CourseOption[],
  preferences?: Preferences,
  lockedSections?: Record<string, string>,
  topN?: number
): ScheduleResult[] {
  return generateValidSchedules(courseOptions, preferences || {}, lockedSections || {}, topN || 10)
}

