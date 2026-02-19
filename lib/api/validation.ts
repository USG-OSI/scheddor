/**
 * API request/response validation helpers
 */

import { z } from "zod"
import { NextResponse } from "next/server"

/**
 * Zod schema for CourseOption (for API validation)
 */
export const courseOptionSchema = z.object({
  courseId: z.string().min(1),
  title: z.string().min(1),
  sections: z.array(
    z.object({
      sectionId: z.string().min(1),
      crn: z.string().min(1),
      instructor: z.string().optional(),
      location: z.string().optional(),
      meeting_times: z.array(
        z.object({
          days: z.array(z.string()),
          start_time: z.string().regex(/^\d{2}:\d{2}$/),
          end_time: z.string().regex(/^\d{2}:\d{2}$/),
        })
      ),
    })
  ),
})

/**
 * Schema for MyADA import request (scraped data)
 */
export const myadaImportRequestSchema = z.object({
  scrapedRows: z.array(z.any()),
  term: z.string().optional(),
  // Also accept already-normalized courseOptions
  courseOptions: z.array(courseOptionSchema).optional(),
})

/**
 * Schema for schedule generation request
 */
export const scheduleGenerateRequestSchema = z.object({
  courseOptions: z.array(courseOptionSchema).min(1),
  preferences: z
    .object({
      noMorningBefore: z.string().regex(/^\d{2}:\d{2}$/).optional(),
      preferFreeDay: z.enum(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]).optional(),
      minimizeGaps: z.boolean().optional(),
    })
    .optional(),
  lockedSections: z.record(z.string()).optional(),
  topN: z.number().int().positive().max(100).optional(),
})

/**
 * Create a standardized error response
 */
export function createErrorResponse(message: string, status: number = 400) {
  return NextResponse.json({ error: message }, { status })
}

