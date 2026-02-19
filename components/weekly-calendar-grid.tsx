"use client"

import { useMemo } from "react"
import type { Course } from "@/components/schedule-planner"
import { generateTimeSlots, timeSlotToMinutes, formatTime, timeToMinutes } from "@/lib/utils/calendar"

type WeeklyCalendarGridProps = {
  courses: Course[]
  onEditCourse: (course: Course) => void
  onDeleteCourse: (courseId: string) => void
  settingsKey?: number // Force re-render when settings change
}

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
const DAY_SHORT_MAP: Record<string, string> = {
  Mon: "Monday",
  Tues: "Tuesday",
  Wed: "Wednesday",
  Thurs: "Thursday",
  Fri: "Friday",
  Sat: "Saturday",
  Sun: "Sunday",
}

export function WeeklyCalendarGrid({ courses, onEditCourse, onDeleteCourse, settingsKey }: WeeklyCalendarGridProps) {
  // Generate time slots from settings - re-compute when settings change
  const TIME_SLOTS = useMemo(() => generateTimeSlots(), [settingsKey])

  console.log("[v0] Rendering calendar with courses:", courses)

  const getCoursesForCell = (day: string, timeSlot: string) => {
    const slotMinutes = timeSlotToMinutes(timeSlot)
    const cellCourses: Array<{ course: Course; meetingTime: any }> = []

    courses.forEach((course) => {
      if (!course.meeting_times || course.meeting_times.length === 0) {
        console.log("[v0] Course has no meeting times:", course)
        return
      }

      course.meeting_times.forEach((meetingTime) => {
        // Check if this meeting time includes the current day
        const hasDay = meetingTime.days.some((d) => DAY_SHORT_MAP[d] === day)

        if (!hasDay) return

        const startMinutes = timeToMinutes(meetingTime.start_time)
        const endMinutes = timeToMinutes(meetingTime.end_time)

        if (startMinutes <= slotMinutes && slotMinutes < endMinutes) {
          cellCourses.push({ course, meetingTime })
        }
      })
    })

    return cellCourses
  }

  const isFirstSlotOfCourse = (meetingTime: any, timeSlot: string) => {
    const slotMinutes = timeSlotToMinutes(timeSlot)
    const startMinutes = timeToMinutes(meetingTime.start_time)
    return slotMinutes === startMinutes
  }

  // Base height for a 30-minute slot (matches the row height: min-h-16 ≈ 4rem)
  const SLOT_HEIGHT_REM = 4

  const getCourseHeightRem = (meetingTime: any) => {
    const startMinutes = timeToMinutes(meetingTime.start_time)
    const endMinutes = timeToMinutes(meetingTime.end_time)
    const durationMinutes = endMinutes - startMinutes
    // Use exact proportional height instead of rounding to the next 30-minute block
    return (durationMinutes / 30) * SLOT_HEIGHT_REM
  }

  return (
    <div
      className="border rounded-lg overflow-hidden w-full"
      style={{
        backgroundColor: "var(--grid-bg)",
        color: "var(--grid-text)",
        borderColor: "var(--grid-border)"
      }}
    >
      <div className="grid grid-cols-8 border-b" style={{ borderColor: "var(--grid-border)" }}>
        <div
          className="border-r p-2 md:p-3 font-semibold text-xs md:text-base whitespace-nowrap"
          style={{
            backgroundColor: "var(--grid-header-bg)",
            borderColor: "var(--grid-border)",
            color: "var(--grid-text)"
          }}
        ></div>
        {DAYS.map((day) => (
          <div
            key={day}
            className="border-r last:border-r-0 p-2 md:p-3 font-semibold text-center text-xs md:text-base whitespace-nowrap"
            style={{
              backgroundColor: "var(--grid-header-bg)",
              borderColor: "var(--grid-border)",
              color: "var(--grid-text)"
            }}
          >
            {day}
          </div>
        ))}
      </div>

      {TIME_SLOTS.map((timeSlot) => (
        <div
          key={timeSlot}
          className="grid grid-cols-8 border-b last:border-b-0 min-h-16"
          style={{ borderColor: "var(--grid-border)" }}
        >
          <div
            className="border-r p-2 md:p-3 font-medium text-xs md:text-sm whitespace-nowrap"
            style={{
              backgroundColor: "var(--grid-time-bg)",
              borderColor: "var(--grid-border)",
              color: "var(--grid-text)"
            }}
          >
            {timeSlot}
          </div>
          {DAYS.map((day) => {
            const cellCourses = getCoursesForCell(day, timeSlot)
            const firstCourseData = cellCourses.find((data) => isFirstSlotOfCourse(data.meetingTime, timeSlot))

            return (
              <div
                key={`${day}-${timeSlot}`}
                className="border-r last:border-r-0 relative"
                style={{ borderColor: "var(--grid-border)" }}
              >
                {firstCourseData && (
                  <div
                    className="absolute inset-0 m-1 p-2 border-l-4 rounded-md cursor-pointer hover:opacity-80 transition-opacity"
                    style={{
                      backgroundColor: firstCourseData.course.color,
                      height: `${getCourseHeightRem(firstCourseData.meetingTime)}rem`,
                      borderLeftColor: firstCourseData.course.color,
                      filter: "brightness(0.95)",
                    }}
                    onClick={() => onEditCourse(firstCourseData.course)}
                  >
                    <div className="font-bold text-sm" style={{ color: "var(--grid-text)" }}>
                      {firstCourseData.course.course_title}
                      {firstCourseData.course.course_type && ` ${firstCourseData.course.course_type}`}
                    </div>
                    <div className="text-xs mt-1" style={{ color: "var(--grid-muted)" }}>
                      {formatTime(firstCourseData.meetingTime.start_time)}-
                      {formatTime(firstCourseData.meetingTime.end_time)}
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      ))}
    </div>
  )
}
