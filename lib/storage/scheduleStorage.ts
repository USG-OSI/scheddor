import type { Course } from "@/components/schedule-planner"

const STORAGE_KEY = "schedule_v2"
const APP_SETTINGS_KEY = "scheddor_app_settings"

export interface ScheduleEntry {
  id: string
  title: string
  courses: Course[]
}

export interface ScheduleData {
  version: number
  updatedAt: number
  activeScheduleId: string
  schedules: ScheduleEntry[]
}

const createDefaultSchedule = (): ScheduleEntry => ({
  id: "default",
  title: "Schedule Title",
  courses: [],
})

const defaultData: ScheduleData = {
  version: 2,
  updatedAt: Date.now(),
  activeScheduleId: "default",
  schedules: [createDefaultSchedule()],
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
      // Try to migrate from old single-schedule storage if it exists
      const legacy = localStorage.getItem("schedule_v1")
      if (legacy) {
        try {
          const legacyParsed = JSON.parse(legacy) as {
            courses?: Course[]
            settings?: { scheduleTitle?: string }
          }
          const title = legacyParsed.settings?.scheduleTitle || "Schedule Title"
          const courses = Array.isArray(legacyParsed.courses) ? legacyParsed.courses : []
          const validatedCourses = courses.map((course) => ({
            ...course,
            meeting_times: course.meeting_times || [],
          }))

          const migrated: ScheduleData = {
            version: 2,
            updatedAt: Date.now(),
            activeScheduleId: "default",
            schedules: [
              {
                id: "default",
                title,
                courses: validatedCourses,
              },
            ],
          }

          saveScheduleData(migrated)
          return migrated
        } catch (e) {
          console.error("[Storage] Error migrating legacy schedule data:", e)
          return defaultData
        }
      }

      return defaultData
    }

    const parsed = JSON.parse(stored) as ScheduleData

    // Validate basic structure
    if (typeof parsed !== "object" || !Array.isArray(parsed.schedules) || !parsed.activeScheduleId) {
      console.warn("[Storage] Invalid data structure, resetting to default")
      return defaultData
    }

    const validatedSchedules: ScheduleEntry[] = parsed.schedules.map((schedule) => ({
      id: schedule.id || crypto.randomUUID(),
      title: schedule.title || "Schedule",
      courses: (schedule.courses || []).map((course) => ({
        ...course,
        meeting_times: course.meeting_times || [],
      })),
    }))

    let activeScheduleId = parsed.activeScheduleId
    if (!validatedSchedules.some((s) => s.id === activeScheduleId)) {
      activeScheduleId = validatedSchedules[0]?.id ?? createDefaultSchedule().id
    }

    return {
      version: 2,
      updatedAt: parsed.updatedAt || Date.now(),
      activeScheduleId,
      schedules: validatedSchedules.length > 0 ? validatedSchedules : [createDefaultSchedule()],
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
export function getActiveSchedule(data?: ScheduleData): ScheduleEntry {
  const loaded = data ?? loadScheduleData()
  const active = loaded.schedules.find((s) => s.id === loaded.activeScheduleId)
  return active ?? loaded.schedules[0] ?? createDefaultSchedule()
}

/**
 * Get all courses for the active schedule
 */
export function getCourses(): Course[] {
  const data = loadScheduleData()
  return getActiveSchedule(data).courses
}

/**
 * Save courses
 */
export function saveCourses(courses: Course[]): void {
  const data = loadScheduleData()
  const active = getActiveSchedule(data)
  const updatedSchedules = data.schedules.map((s) =>
    s.id === active.id
      ? {
          ...s,
          courses,
        }
      : s,
  )

  saveScheduleData({
    ...data,
    schedules: updatedSchedules,
  })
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
 * Import courses from JSON (into active schedule)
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
 * Import courses into a specific schedule by ID
 */
export function importCoursesIntoSchedule(scheduleId: string, importedCourses: Course[]): void {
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

  const data = loadScheduleData()
  const targetSchedule = data.schedules.find((s) => s.id === scheduleId)
  if (!targetSchedule) {
    throw new Error(`Schedule with id ${scheduleId} not found`)
  }

  const updatedSchedules = data.schedules.map((s) =>
    s.id === scheduleId
      ? {
          ...s,
          courses: validatedCourses,
        }
      : s,
  )

  saveScheduleData({
    ...data,
    schedules: updatedSchedules,
  })
}

export interface AppSettings {
  calendarStartTime?: string
  calendarEndTime?: string
  timeInterval?: "15" | "30" | "60"
  weekStartsOn?: "monday" | "sunday"
  showWeekends?: boolean
  defaultDuration?: string
}

/**
 * Get app-wide settings
 */
export function getAppSettings(): AppSettings {
  if (!isLocalStorageAvailable()) {
    return {}
  }

  try {
    const stored = localStorage.getItem(APP_SETTINGS_KEY)
    if (!stored) return {}
    return JSON.parse(stored) as AppSettings
  } catch (error) {
    console.error("[Storage] Error loading app settings:", error)
    return {}
  }
}

/**
 * Update app-wide settings
 */
export function updateAppSettings(settings: Partial<AppSettings>): void {
  if (!isLocalStorageAvailable()) {
    console.warn("[Storage] localStorage is not available")
    return
  }

  try {
    const current = getAppSettings()
    const updated = { ...current, ...settings }
    localStorage.setItem(APP_SETTINGS_KEY, JSON.stringify(updated))
  } catch (error) {
    console.error("[Storage] Error saving app settings:", error)
    throw error
  }
}

/**
 * Get schedule settings for the active schedule (currently only title)
 */
export function getSettings(): { scheduleTitle?: string } {
  const data = loadScheduleData()
  const active = getActiveSchedule(data)
  return { scheduleTitle: active.title }
}

/**
 * Update schedule settings for the active schedule (currently only title)
 */
export function updateSettings(settings: { scheduleTitle?: string }): void {
  const data = loadScheduleData()
  const active = getActiveSchedule(data)
  const updatedSchedules = data.schedules.map((s) =>
    s.id === active.id
      ? {
          ...s,
          title: settings.scheduleTitle ?? s.title,
        }
      : s,
  )

  saveScheduleData({
    ...data,
    schedules: updatedSchedules,
  })
}

/**
 * Return all schedules (for listing)
 */
export function getAllSchedules(): { id: string; title: string }[] {
  const data = loadScheduleData()
  return data.schedules.map((s) => ({ id: s.id, title: s.title }))
}

/**
 * Create a new empty schedule and make it active
 */
export function createSchedule(title?: string): ScheduleEntry {
  const data = loadScheduleData()
  const newSchedule: ScheduleEntry = {
    id: crypto.randomUUID(),
    title: title || `Schedule ${data.schedules.length + 1}`,
    courses: [],
  }

  const updated: ScheduleData = {
    ...data,
    activeScheduleId: newSchedule.id,
    schedules: [...data.schedules, newSchedule],
  }

  saveScheduleData(updated)
  return newSchedule
}

/**
 * Set the active schedule by id
 */
export function setActiveSchedule(id: string): void {
  const data = loadScheduleData()
  if (!data.schedules.some((s) => s.id === id)) return
  saveScheduleData({
    ...data,
    activeScheduleId: id,
  })
}

