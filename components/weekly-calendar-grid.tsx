"use client"

import type { Course } from "@/components/schedule-planner"
import { cn } from "@/lib/utils"

type WeeklyCalendarGridProps = {
  courses: Course[]
  onEditCourse: (course: Course) => void
  onDeleteCourse: (courseId: string) => void
}

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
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

const getColorClass = (color: string) => {
  const colors: Record<string, string> = {
    blue: "bg-blue-400/40 border-blue-600 text-blue-950",
    green: "bg-green-400/40 border-green-600 text-green-950",
    red: "bg-red-400/50 border-red-600 text-red-950",
    yellow: "bg-yellow-400/50 border-yellow-600 text-yellow-950",
    purple: "bg-purple-400/40 border-purple-600 text-purple-950",
    pink: "bg-pink-400/40 border-pink-600 text-pink-950",
    cyan: "bg-cyan-400/40 border-cyan-600 text-cyan-950",
    olive: "bg-lime-400/40 border-lime-700 text-lime-950",
  }
  return colors[color] || colors.blue
}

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

export function WeeklyCalendarGrid({ courses, onEditCourse, onDeleteCourse }: WeeklyCalendarGridProps) {
  console.log("[v0] Rendering calendar with courses:", courses)

  const getCoursesForCell = (day: string, timeSlot: string) => {
    const slotMinutes = timeSlotToMinutes(timeSlot)

    return courses.filter((course) => {
      if (course.day_of_week !== day) return false

      const startMinutes = timeToMinutes(course.start_time)
      const endMinutes = timeToMinutes(course.end_time)

      return startMinutes <= slotMinutes && slotMinutes < endMinutes
    })
  }

  const isFirstSlotOfCourse = (course: Course, timeSlot: string) => {
    const slotMinutes = timeSlotToMinutes(timeSlot)
    const startMinutes = timeToMinutes(course.start_time)
    return slotMinutes === startMinutes
  }

  const getCourseSpan = (course: Course) => {
    const startMinutes = timeToMinutes(course.start_time)
    const endMinutes = timeToMinutes(course.end_time)
    const durationMinutes = endMinutes - startMinutes
    return Math.ceil(durationMinutes / 30) // Each slot is 30 minutes
  }

  return (
    <div className="border border-border bg-card rounded-lg overflow-hidden">
      <div className="grid grid-cols-7 border-b border-border">
        <div className="border-r border-border p-3 bg-muted font-semibold"></div>
        {DAYS.map((day) => (
          <div key={day} className="border-r border-border last:border-r-0 p-3 bg-muted font-semibold text-center">
            {day}
          </div>
        ))}
      </div>

      {TIME_SLOTS.map((timeSlot) => (
        <div key={timeSlot} className="grid grid-cols-7 border-b border-border last:border-b-0 min-h-16">
          <div className="border-r border-border p-3 bg-muted/50 font-medium text-sm">{timeSlot}</div>
          {DAYS.map((day) => {
            const cellCourses = getCoursesForCell(day, timeSlot)
            const firstCourse = cellCourses.find((c) => isFirstSlotOfCourse(c, timeSlot))

            return (
              <div key={`${day}-${timeSlot}`} className="border-r border-border last:border-r-0 relative">
                {firstCourse && (
                  <div
                    className={cn(
                      "absolute inset-0 p-2 border-l-4 cursor-pointer hover:opacity-80 transition-opacity",
                      getColorClass(firstCourse.color),
                    )}
                    style={{
                      height: `${getCourseSpan(firstCourse) * 4}rem`,
                    }}
                    onClick={() => onEditCourse(firstCourse)}
                  >
                    <div className="font-bold text-sm">
                      {firstCourse.course_name} {firstCourse.course_code}
                    </div>
                    <div className="text-xs mt-1">
                      {firstCourse.start_time.substring(0, 5)}
                      {Number.parseInt(firstCourse.start_time.split(":")[0]) >= 12 ? "PM" : "AM"}-
                      {firstCourse.end_time.substring(0, 5)}
                      {Number.parseInt(firstCourse.end_time.split(":")[0]) >= 12 ? "PM" : "PM"}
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
