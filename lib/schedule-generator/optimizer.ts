import type { CourseOption, Section, ScheduleResult, Preferences } from "./types"
import { sectionConflictsWithList } from "./conflict-detector"
import { createScheduleResult } from "./scoring"

/**
 * Generate valid schedules using backtracking with pruning
 * 
 * @param courseOptions - Available courses with their section options
 * @param preferences - Scoring preferences
 * @param lockedSections - Map of courseId -> sectionId for locked sections
 * @param topN - Number of top schedules to return (default 10)
 * @returns Array of ScheduleResult sorted by score (highest first)
 */
export function generateValidSchedules(
  courseOptions: CourseOption[],
  preferences: Preferences = {},
  lockedSections: Record<string, string> = {},
  topN: number = 10
): ScheduleResult[] {
  const validSchedules: ScheduleResult[] = []

  /**
   * Backtracking function to build schedules
   */
  function backtrack(
    currentSections: Section[],
    remainingCourses: CourseOption[]
  ): void {
    // Base case: all courses have been assigned a section
    if (remainingCourses.length === 0) {
      const result = createScheduleResult([...currentSections], preferences)
      validSchedules.push(result)
      return
    }

    // Get the next course to assign
    const [currentCourse, ...restCourses] = remainingCourses

    // Determine which sections are eligible for this course
    let eligibleSections: Section[]
    if (lockedSections[currentCourse.courseId]) {
      // Only the locked section is eligible
      const lockedSectionId = lockedSections[currentCourse.courseId]
      const lockedSection = currentCourse.sections.find(
        (s) => s.sectionId === lockedSectionId
      )
      if (!lockedSection) {
        // Locked section doesn't exist, skip this branch
        return
      }
      eligibleSections = [lockedSection]
    } else {
      // All sections are eligible
      eligibleSections = currentCourse.sections
    }

    // Try each eligible section
    for (const section of eligibleSections) {
      // Pruning: check if this section conflicts with already chosen sections
      if (sectionConflictsWithList(section, currentSections)) {
        continue // Skip conflicting sections immediately
      }

      // Add this section and recurse
      currentSections.push(section)
      backtrack(currentSections, restCourses)
      currentSections.pop() // Backtrack
    }
  }

  // Start backtracking
  backtrack([], courseOptions)

  // Sort by score (highest first) and return top N
  validSchedules.sort((a, b) => b.score - a.score)
  return validSchedules.slice(0, topN)
}

