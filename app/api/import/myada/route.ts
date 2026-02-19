/**
 * MyADA Import API Route
 * 
 * Transforms scraped MyADA course data into CourseOption[] format for schedule generation.
 * 
 * Sample request payload:
 * ```json
 * {
 *   "scrapedRows": [
 *     {
 *       "subject": "CS",
 *       "number": "101",
 *       "title": "Introduction to Computer Science",
 *       "section": "001",
 *       "crn": "12345",
 *       "instructor": "Dr. Smith",
 *       "location": "Room 101",
 *       "days": "MWF",
 *       "time": "09:00 AM - 10:00 AM"
 *     },
 *     {
 *       "subject": "CS",
 *       "number": "101",
 *       "title": "Introduction to Computer Science",
 *       "section": "002",
 *       "crn": "12346",
 *       "instructor": "Dr. Jones",
 *       "location": "Room 102",
 *       "days": "TTh",
 *       "time": "10:30 AM - 12:00 PM"
 *     }
 *   ],
 *   "term": "Fall 2024"
 * }
 * ```
 * 
 * Or accept already-normalized format:
 * ```json
 * {
 *   "courseOptions": [
 *     {
 *       "courseId": "cs101",
 *       "title": "Introduction to Computer Science",
 *       "sections": [...]
 *     }
 *   ]
 * }
 * ```
 */

import { NextRequest, NextResponse } from "next/server"
import { myadaImportRequestSchema, courseOptionSchema } from "@/lib/api/validation"
import type { CourseOption, Section, MeetingTime } from "@/lib/types/schedule"
import { corsHeaders } from "@/lib/api/cors"

/**
 * Normalize day abbreviations to standard format
 * Handles various formats: "MWF", "Mon Wed Fri", "M W F", "TTh", "R", etc.
 */
function normalizeDays(daysInput: string | string[]): string[] {
  // If already an array, normalize each element
  if (Array.isArray(daysInput)) {
    return daysInput.map(normalizeDay)
  }

  const dayMap: Record<string, string> = {
    M: "Mon",
    Mon: "Mon",
    Monday: "Mon",
    T: "Tue",
    Tu: "Tue",
    Tue: "Tue",
    Tues: "Tue",
    Tuesday: "Tue",
    W: "Wed",
    Wed: "Wed",
    Wednesday: "Wed",
    Th: "Thu",
    R: "Thu", // Common: R = Thursday
    Thu: "Thu",
    Thurs: "Thu",
    Thursday: "Thu",
    F: "Fri",
    Fri: "Fri",
    Friday: "Fri",
    Sa: "Sat",
    Sat: "Sat",
    Saturday: "Sat",
    Su: "Sun",
    Sun: "Sun",
    Sunday: "Sun",
  }

  const dayStr = String(daysInput).trim()

  // Handle compact format like "MWF", "TTh", "MW" (no separators)
  if (/^[MTWRFS][TWRFS]?[WRFS]?[FS]?$/i.test(dayStr) && dayStr.length <= 4) {
    const normalized: string[] = []
    let i = 0
    while (i < dayStr.length) {
      // Try 2-character match first (Th, Tu, etc.)
      if (i + 1 < dayStr.length) {
        const twoChar = dayStr.substring(i, i + 2)
        const normalizedDay = dayMap[twoChar] || dayMap[twoChar.charAt(0).toUpperCase() + twoChar.slice(1).toLowerCase()]
        if (normalizedDay && !normalized.includes(normalizedDay)) {
          normalized.push(normalizedDay)
          i += 2
          continue
        }
      }
      // Try 1-character match
      const oneChar = dayStr[i]
      const normalizedDay = dayMap[oneChar] || dayMap[oneChar.toUpperCase()]
      if (normalizedDay && !normalized.includes(normalizedDay)) {
        normalized.push(normalizedDay)
      }
      i += 1
    }
    if (normalized.length > 0) {
      return normalized
    }
  }

  // Handle spaced/separated formats: "Mon Wed Fri", "M W F", "Monday, Wednesday", etc.
  const tokens = dayStr.split(/[\s,]+/).filter((t) => t.length > 0)
  const normalized: string[] = []
  for (const token of tokens) {
    const normalizedDay = dayMap[token] || dayMap[token.charAt(0).toUpperCase() + token.slice(1).toLowerCase()]
    if (normalizedDay && !normalized.includes(normalizedDay)) {
      normalized.push(normalizedDay)
    }
  }

  return normalized.length > 0 ? normalized : []
}

function normalizeDay(day: string): string {
  const dayMap: Record<string, string> = {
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
  return dayMap[day] || day
}

/**
 * Parse time string to HH:MM format (24-hour)
 * Handles formats like "09:00 AM", "9:00 AM - 10:30 AM", "14:00", etc.
 */
function parseTime(timeStr: string): { start: string; end: string } | null {
  if (!timeStr || typeof timeStr !== "string") return null

  const trimmed = timeStr.trim()

  // Handle range format: "09:00 AM - 10:30 AM" or "9:00-10:30"
  const rangeMatch = trimmed.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?\s*[-–—]\s*(\d{1,2}):(\d{2})\s*(AM|PM)?/i)
  if (rangeMatch) {
    const [, startH, startM, startPeriod, endH, endM, endPeriod] = rangeMatch
    const start = convertTo24Hour(Number.parseInt(startH), Number.parseInt(startM), startPeriod?.toUpperCase() || "")
    const end = convertTo24Hour(Number.parseInt(endH), Number.parseInt(endM), endPeriod?.toUpperCase() || "")
    if (start && end) {
      return { start, end }
    }
  }

  // Try single time (assume 1 hour duration)
  const singleMatch = trimmed.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i)
  if (singleMatch) {
    const [, hour, minute, period] = singleMatch
    const start = convertTo24Hour(Number.parseInt(hour), Number.parseInt(minute), period?.toUpperCase() || "")
    if (start) {
      // Default to 1 hour duration
      const [h, m] = start.split(":").map(Number)
      const endMinutes = h * 60 + m + 60
      const endH = Math.floor(endMinutes / 60)
      const endM = endMinutes % 60
      const end = `${endH.toString().padStart(2, "0")}:${endM.toString().padStart(2, "0")}`
      return { start, end }
    }
  }

  return null
}

/**
 * Convert hour/minute/period to HH:MM (24-hour format)
 */
function convertTo24Hour(hour: number, minute: number, period: string): string | null {
  if (Number.isNaN(hour) || Number.isNaN(minute)) return null
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null

  // If already 24-hour format (hour > 12 and no period)
  if (hour > 12 && !period) {
    return `${hour.toString().padStart(2, "0")}:${minute.toString().padStart(2, "0")}`
  }

  // Convert 12-hour to 24-hour
  if (period === "AM") {
    if (hour === 12) hour = 0 // 12 AM = 00:00
  } else if (period === "PM") {
    if (hour !== 12) hour += 12 // 1 PM = 13:00, but 12 PM = 12:00
  } else {
    // No period, assume 24-hour if hour > 12, otherwise ambiguous
    // For safety, if hour <= 12 and no period, assume it's already 24-hour
  }

  return `${hour.toString().padStart(2, "0")}:${minute.toString().padStart(2, "0")}`
}

/**
 * Transform a single scraped row into a Section
 */
function rowToSection(row: any): Section | null {
  // Extract required fields (flexible field names)
  const crn = row.crn || row.CRN || row.CourseRegistrationNumber || ""
  const sectionId = row.section || row.sectionId || row.sectionNumber || row.Section || ""
  const instructor = row.instructor || row.Instructor || row.professor || row.Professor || undefined
  const location = row.location || row.Location || row.room || row.Room || undefined
  const daysInput = row.days || row.Days || row.day || row.Day || row.meetingDays || ""
  const timeInput = row.time || row.Time || row.meetingTime || row.meeting_time || row.meetingTimes || ""

  if (!crn || !sectionId) {
    return null // Required fields missing
  }

  const days = normalizeDays(daysInput)
  const timeRange = parseTime(timeInput)

  if (days.length === 0 || !timeRange) {
    // If no valid meeting times, create section with empty array
    // (may be online or TBA)
    return {
      sectionId: String(sectionId),
      crn: String(crn),
      instructor: instructor ? String(instructor) : undefined,
      location: location ? String(location) : undefined,
      meeting_times: [],
    }
  }

  const meetingTime: MeetingTime = {
    days,
    start_time: timeRange.start,
    end_time: timeRange.end,
  }

  return {
    sectionId: String(sectionId),
    crn: String(crn),
    instructor: instructor ? String(instructor) : undefined,
    location: location ? String(location) : undefined,
    meeting_times: [meetingTime],
  }
}

/**
 * Transform scraped rows into CourseOption[]
 */
function transformToCourseOptions(scrapedRows: any[]): CourseOption[] {
  // Group rows by course (subject + number)
  const courseMap = new Map<string, { title: string; subject: string; number: string; sections: Section[] }>()

  for (const row of scrapedRows) {
    const subject = (row.subject || row.Subject || row.courseSubject || "").trim()
    const number = (row.number || row.Number || row.courseNumber || row.course_number || "").trim()
    const title = (row.title || row.Title || row.courseTitle || row.course_title || "").trim()

    if (!subject || !number) {
      continue // Skip rows without course identifier
    }

    const courseKey = `${subject}-${number}`.toLowerCase()
    const section = rowToSection(row)

    if (!section) {
      continue // Skip invalid sections
    }

    if (!courseMap.has(courseKey)) {
      courseMap.set(courseKey, {
        title: title || `${subject} ${number}`,
        subject,
        number,
        sections: [],
      })
    }

    const course = courseMap.get(courseKey)!
    course.sections.push(section)
  }

  // Convert to CourseOption format
  const courseOptions: CourseOption[] = []
  for (const [courseKey, course] of courseMap.entries()) {
    if (course.sections.length > 0) {
      courseOptions.push({
        courseId: courseKey, // e.g., "cs-101"
        title: course.title,
        sections: course.sections,
      })
    }
  }

  return courseOptions
}

/**
 * OPTIONS handler for CORS preflight
 */
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: corsHeaders,
  })
}

/**
 * POST handler for MyADA import
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // Validate request body
    const validationResult = myadaImportRequestSchema.safeParse(body)
    if (!validationResult.success) {
      return NextResponse.json(
        { error: `Invalid request: ${validationResult.error.message}` },
        { status: 400, headers: corsHeaders }
      )
    }

    const { scrapedRows, courseOptions: providedCourseOptions, term } = validationResult.data

      // If courseOptions are already provided (normalized), validate and return
      if (providedCourseOptions && providedCourseOptions.length > 0) {
        // Validate each courseOption
        const validated = providedCourseOptions.filter((co) => {
          const result = courseOptionSchema.safeParse(co)
          return result.success
        })

        if (validated.length === 0) {
          return NextResponse.json(
            { error: "No valid courseOptions provided" },
            { status: 400, headers: corsHeaders }
          )
        }

        return NextResponse.json(
          {
            courseOptions: validated,
            term,
          },
          { headers: corsHeaders }
        )
      }

      // Transform scraped rows
      if (!Array.isArray(scrapedRows) || scrapedRows.length === 0) {
        return NextResponse.json(
          { error: "scrapedRows must be a non-empty array" },
          { status: 400, headers: corsHeaders }
        )
      }

      const transformedOptions = transformToCourseOptions(scrapedRows)

      if (transformedOptions.length === 0) {
        return NextResponse.json(
          { error: "No valid courses found in scrapedRows" },
          { status: 400, headers: corsHeaders }
        )
      }

      return NextResponse.json(
        {
          courseOptions: transformedOptions,
          term,
        },
        { headers: corsHeaders }
      )
  } catch (error) {
    console.error("[API] MyADA import error:", error)
    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { error: "Invalid JSON in request body" },
        { status: 400, headers: corsHeaders }
      )
    }
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500, headers: corsHeaders }
    )
  }
}

