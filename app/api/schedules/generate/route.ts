/**
 * Schedule Generation API Route
 * 
 * Generates optimal schedules from course options using the schedule generator engine.
 * 
 * Sample request payload:
 * ```json
 * {
 *   "courseOptions": [
 *     {
 *       "courseId": "cs101",
 *       "title": "Introduction to Computer Science",
 *       "sections": [
 *         {
 *           "sectionId": "001",
 *           "crn": "12345",
 *           "instructor": "Dr. Smith",
 *           "location": "Room 101",
 *           "meeting_times": [
 *             {
 *               "days": ["Mon", "Wed", "Fri"],
 *               "start_time": "09:00",
 *               "end_time": "10:00"
 *             }
 *           ]
 *         },
 *         {
 *           "sectionId": "002",
 *           "crn": "12346",
 *           "instructor": "Dr. Jones",
 *           "location": "Room 102",
 *           "meeting_times": [
 *             {
 *               "days": ["Tue", "Thu"],
 *               "start_time": "10:30",
 *               "end_time": "12:00"
 *             }
 *           ]
 *         }
 *       ]
 *     }
 *   ],
 *   "preferences": {
 *     "preferFreeDay": "Fri",
 *     "minimizeGaps": true,
 *     "noMorningBefore": "09:00"
 *   },
 *   "lockedSections": {
 *     "cs101": "001"
 *   },
 *   "topN": 10
 * }
 * ```
 */

import { NextRequest, NextResponse } from "next/server"
import { scheduleGenerateRequestSchema } from "@/lib/api/validation"
import { generateSchedules } from "@/lib/schedule-generator"
import { corsHeaders } from "@/lib/api/cors"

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
 * POST handler for schedule generation
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // Validate request body
    const validationResult = scheduleGenerateRequestSchema.safeParse(body)
    if (!validationResult.success) {
      return NextResponse.json(
        { error: `Invalid request: ${validationResult.error.message}` },
        { status: 400, headers: corsHeaders }
      )
    }

    const { courseOptions, preferences, lockedSections, topN } = validationResult.data

    // Generate schedules
    try {
      const schedules = generateSchedules(courseOptions, preferences || {}, lockedSections || {}, topN || 10)

      return NextResponse.json(
        {
          schedules,
          count: schedules.length,
        },
        { headers: corsHeaders }
      )
    } catch (error) {
      console.error("[API] Schedule generation error:", error)
      return NextResponse.json(
        {
          error: `Schedule generation failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        },
        { status: 500, headers: corsHeaders }
      )
    }
  } catch (error) {
    console.error("[API] Schedule generate route error:", error)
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

