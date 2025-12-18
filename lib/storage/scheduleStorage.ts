import type { Course } from "@/components/schedule-planner"

const STORAGE_KEY = "schedule_v1"

export interface ScheduleData {
  version: number
  updatedAt: number
  courses: Course[]
  settings: {
    scheduleTitle?: string
  }
}

const defaultData: ScheduleData = {
  version: 1,
  updatedAt: Date.now(),
  courses: [],
  settings: {
    scheduleTitle: "Schedule Title",
  },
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
 * Load schedule data from localStorage
 * Returns default data if storage is empty or corrupted
 */
export function loadScheduleData(): ScheduleData {
  if (!isLocalStorageAvailable()) {
    return defaultData
  }

  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (!stored) {
      return defaultData
    }

    const parsed = JSON.parse(stored) as ScheduleData

    // Validate structure
    if (
      typeof parsed !== "object" ||
      !Array.isArray(parsed.courses) ||
      !parsed.settings ||
      typeof parsed.settings !== "object"
    ) {
      console.warn("[Storage] Invalid data structure, resetting to default")
      return defaultData
    }

    // Ensure all courses have meeting_times array
    const validatedCourses = parsed.courses.map((course) => ({
      ...course,
      meeting_times: course.meeting_times || [],
    }))

    return {
      ...parsed,
      courses: validatedCourses,
    }
  } catch (error) {
    console.error("[Storage] Error loading schedule data:", error)
    return defaultData
  }
}

/**
 * Save schedule data to localStorage
 */
export function saveScheduleData(data: ScheduleData): void {
  if (!isLocalStorageAvailable()) {
    console.warn("[Storage] localStorage is not available")
    return
  }

  try {
    const dataToSave: ScheduleData = {
      ...data,
      updatedAt: Date.now(),
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(dataToSave))
  } catch (error) {
    console.error("[Storage] Error saving schedule data:", error)
    // Handle quota exceeded error
    if (error instanceof Error && error.name === "QuotaExceededError") {
      throw new Error("Storage quota exceeded. Please remove some courses.")
    }
    throw error
  }
}

/**
 * Get all courses
 */
export function getCourses(): Course[] {
  const data = loadScheduleData()
  return data.courses
}

/**
 * Save courses
 */
export function saveCourses(courses: Course[]): void {
  const data = loadScheduleData()
  data.courses = courses
  saveScheduleData(data)
}

/**
 * Add a new course
 */
export function addCourse(course: Course): void {
  const courses = getCourses()
  courses.push(course)
  saveCourses(courses)
}

/**
 * Update an existing course
 */
export function updateCourse(courseId: string, updates: Partial<Course>): void {
  const courses = getCourses()
  const index = courses.findIndex((c) => c.id === courseId)
  if (index !== -1) {
    courses[index] = { ...courses[index], ...updates }
    saveCourses(courses)
  }
}

/**
 * Delete a course
 */
export function deleteCourse(courseId: string): void {
  const courses = getCourses()
  const filtered = courses.filter((c) => c.id !== courseId)
  saveCourses(filtered)
}

/**
 * Clear all courses
 */
export function clearAllCourses(): void {
  saveCourses([])
}

/**
 * Import courses from JSON
 */
export function importCourses(importedCourses: Course[]): void {
  // Validate imported courses structure
  const validatedCourses = importedCourses
    .map((course) => {
      // Ensure required fields exist
      if (!course.id || !course.course_title || !course.color) {
        return null
      }
      return {
        ...course,
        meeting_times: course.meeting_times || [],
        course_type: course.course_type || null,
        instructor: course.instructor || null,
        location: course.location || null,
      }
    })
    .filter((course): course is Course => course !== null)

  saveCourses(validatedCourses)
}

/**
 * Get schedule settings
 */
export function getSettings(): ScheduleData["settings"] {
  const data = loadScheduleData()
  return data.settings
}

/**
 * Update schedule settings
 */
export function updateSettings(settings: Partial<ScheduleData["settings"]>): void {
  const data = loadScheduleData()
  data.settings = { ...data.settings, ...settings }
  saveScheduleData(data)
}
