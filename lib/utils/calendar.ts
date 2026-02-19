import { getAppSettings } from "@/lib/storage/scheduleStorage"

export function generateTimeSlots(): string[] {
  if (typeof window === "undefined") {
    // SSR fallback
    return [
      "11:00AM", "11:30AM", "12:00PM", "12:30PM", "1:00PM", "1:30PM",
      "2:00PM", "2:30PM", "3:00PM", "3:30PM", "4:00PM", "4:30PM",
      "5:00PM", "5:30PM", "6:00PM"
    ]
  }

  const settings = getAppSettings()
  const startTime = settings.calendarStartTime || "11:00"
  const endTime = settings.calendarEndTime || "18:00"
  const interval = settings.timeInterval || "30"

  const slots: string[] = []
  const [startHour, startMin] = startTime.split(":").map(Number)
  const [endHour, endMin] = endTime.split(":").map(Number)

  const startMinutes = startHour * 60 + startMin
  const endMinutes = endHour * 60 + endMin
  const intervalNum = Number.parseInt(interval)

  for (let minutes = startMinutes; minutes < endMinutes; minutes += intervalNum) {
    const hour = Math.floor(minutes / 60)
    const min = minutes % 60
    const period = hour >= 12 ? "PM" : "AM"
    const displayHour = hour > 12 ? hour - 12 : hour === 0 ? 12 : hour
    const timeStr = `${displayHour}:${min.toString().padStart(2, "0")}${period}`
    slots.push(timeStr)
  }

  return slots
}

export function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(":")
  return Number.parseInt(hours) * 60 + Number.parseInt(minutes)
}

export function timeSlotToMinutes(slot: string): number {
  const timeStr = slot.replace("AM", "").replace("PM", "")
  const [hours, minutes] = timeStr.split(":")
  let hour = Number.parseInt(hours)
  if (slot.includes("PM") && hour !== 12) hour += 12
  if (slot.includes("AM") && hour === 12) hour = 0
  return hour * 60 + Number.parseInt(minutes)
}

export function formatTime(time: string): string {
  const [hours, minutes] = time.split(":")
  const hour = Number.parseInt(hours)
  const period = hour >= 12 ? "PM" : "AM"
  const displayHour = hour > 12 ? hour - 12 : hour === 0 ? 12 : hour
  return `${displayHour}:${minutes}${period}`
}

