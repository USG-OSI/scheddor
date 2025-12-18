"use client"

import type { Course } from "@/components/schedule-planner"

type WeeklyCalendarGridProps = {
  courses: Course[]
  onEditCourse: (course: Course) => void
  onDeleteCourse: (courseId: string) => void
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

const TIME_SLOTS = [
  "11:00AM",
  "11:30AM",
  "12:00PM",
  "12:30PM",
  "1:00PM",
  "1:30PM",
  "2:00PM",
  "2:30PM",
  "3:00PM",
  "3:30PM",
  "4:00PM",
  "4:30PM",
  "5:00PM",
  "5:30PM",
  "6:00PM",
]

const timeToMinutes = (time: string) => {
  const [hours, minutes] = time.split(":")
  return Number.parseInt(hours) * 60 + Number.parseInt(minutes)
}

const timeSlotToMinutes = (slot: string) => {
  const timeStr = slot.replace("AM", "").replace("PM", "")
  const [hours, minutes] = timeStr.split(":")
  let hour = Number.parseInt(hours)
  if (slot.includes("PM") && hour !== 12) hour += 12
  if (slot.includes("AM") && hour === 12) hour = 0
  return hour * 60 + Number.parseInt(minutes)
}

const formatTime = (time: string) => {
  const [hours, minutes] = time.split(":")
  const hour = Number.parseInt(hours)
  const period = hour >= 12 ? "PM" : "AM"
  const displayHour = hour > 12 ? hour - 12 : hour === 0 ? 12 : hour
  return `${displayHour}:${minutes}${period}`
}

export function WeeklyCalendarGrid({ courses, onEditCourse, onDeleteCourse }: WeeklyCalendarGridProps) {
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
      className="border border-border rounded-lg overflow-hidden"
      style={{ backgroundColor: "#020617", color: "#e5e7eb" }}
    >
      <div className="grid grid-cols-8 border-b border-border">
        <div
          className="border-r border-border p-3 font-semibold"
          style={{ backgroundColor: "#050a18" }}
        ></div>
        {DAYS.map((day) => (
          <div
            key={day}
            className="border-r border-border last:border-r-0 p-3 font-semibold text-center"
            style={{ backgroundColor: "#050a18" }}
          >
            {day}
          </div>
        ))}
      </div>

      {TIME_SLOTS.map((timeSlot) => (
        <div key={timeSlot} className="grid grid-cols-8 border-b border-border last:border-b-0 min-h-16">
          <div
            className="border-r border-border p-3 font-medium text-sm"
            style={{ backgroundColor: "#030712" }}
          >
            {timeSlot}
          </div>
          {DAYS.map((day) => {
            const cellCourses = getCoursesForCell(day, timeSlot)
            const firstCourseData = cellCourses.find((data) => isFirstSlotOfCourse(data.meetingTime, timeSlot))

            return (
              <div key={`${day}-${timeSlot}`} className="border-r border-border last:border-r-0 relative">
                {firstCourseData && (
                  <div
                    className="absolute inset-0 m-1 p-2 border-l-4 rounded-md cursor-pointer hover:opacity-80 transition-opacity text-gray-900"
                    style={{
                      backgroundColor: firstCourseData.course.color,
                      height: `${getCourseHeightRem(firstCourseData.meetingTime)}rem`,
                      borderLeftColor: firstCourseData.course.color,
                      filter: "brightness(0.95)",
                    }}
                    onClick={() => onEditCourse(firstCourseData.course)}
                  >
                    <div className="font-bold text-sm">
                      {firstCourseData.course.course_title}
                      {firstCourseData.course.course_type && ` ${firstCourseData.course.course_type}`}
                    </div>
                    <div className="text-xs mt-1">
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
