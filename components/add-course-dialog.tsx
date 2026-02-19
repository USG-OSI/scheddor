"use client"

import type React from "react"
import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useToast } from "@/hooks/use-toast"
import { X, Plus, Trash2 } from "lucide-react"
import { Checkbox } from "@/components/ui/checkbox"
import { addCourse } from "@/lib/storage/scheduleStorage"
import type { Course, MeetingTime as CourseMeetingTime } from "@/components/schedule-planner"

const DAYS = [
  { value: "Mon", label: "Mon" },
  { value: "Tues", label: "Tues" },
  { value: "Wed", label: "Wed" },
  { value: "Thurs", label: "Thurs" },
  { value: "Fri", label: "Fri" },
  { value: "Sat", label: "Sat" },
  { value: "Sun", label: "Sun" },
]

const COLOR_PRESETS = [
  { name: "Purple", value: "#CC99CC" },
  { name: "Blue", value: "#87CEEB" },
  { name: "Green", value: "#90EE90" },
  { name: "Yellow", value: "#F0E68C" },
  { name: "Red", value: "#F08080" },
  { name: "Orange", value: "#FFB347" },
  { name: "Pink", value: "#FFB6C1" },
  { name: "Teal", value: "#5F9EA0" },
]

type MeetingTime = {
  id: string // Added ID for better tracking
  days: string[]
  startHour: string
  startMinute: string
  startPeriod: "AM" | "PM"
  endHour: string
  endMinute: string
  endPeriod: "AM" | "PM"
}

type AddCourseDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

export function AddCourseDialog({ open, onOpenChange, onSuccess }: AddCourseDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [activeTab, setActiveTab] = useState<"course" | "event">("course")
  const [courseTitle, setCourseTitle] = useState("")
  const [color, setColor] = useState("#CC99CC")
  const [courseType, setCourseType] = useState("")
  const [instructor, setInstructor] = useState("")
  const [location, setLocation] = useState("")
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [meetingTimes, setMeetingTimes] = useState<MeetingTime[]>([
    {
      id: crypto.randomUUID(),
      days: [],
      startHour: "12",
      startMinute: "00",
      startPeriod: "PM",
      endHour: "1",
      endMinute: "00",
      endPeriod: "PM",
    },
  ])
  const { toast } = useToast()

  const addMeetingTime = () => {
    setMeetingTimes([
      ...meetingTimes,
      {
        id: crypto.randomUUID(),
        days: [],
        startHour: "12",
        startMinute: "00",
        startPeriod: "PM",
        endHour: "1",
        endMinute: "00",
        endPeriod: "PM",
      },
    ])
  }

  const removeMeetingTime = (id: string) => {
    if (meetingTimes.length > 1) {
      setMeetingTimes(meetingTimes.filter((mt) => mt.id !== id))
    } else {
      toast({
        title: "Cannot remove",
        description: "At least one meeting time is required",
        variant: "destructive",
      })
    }
  }

  const updateMeetingTime = (id: string, field: keyof MeetingTime, value: any) => {
    const updated = meetingTimes.map((mt) => (mt.id === id ? { ...mt, [field]: value } : mt))
    setMeetingTimes(updated)
  }

  const toggleDay = (meetingId: string, day: string) => {
    const updated = meetingTimes.map((mt) => {
      if (mt.id === meetingId) {
        const days = mt.days
        if (days.includes(day)) {
          return { ...mt, days: days.filter((d) => d !== day) }
        } else {
          return { ...mt, days: [...days, day] }
        }
      }
      return mt
    })
    setMeetingTimes(updated)
  }

  const convertTo24Hour = (hour: string, period: "AM" | "PM") => {
    let h = Number.parseInt(hour)
    if (period === "PM" && h !== 12) h += 12
    if (period === "AM" && h === 12) h = 0
    return h.toString().padStart(2, "0")
  }

  const validateForm = () => {
    const newErrors: Record<string, string> = {}

    if (!courseTitle.trim()) {
      newErrors.courseTitle = "Course title is required"
    }

    meetingTimes.forEach((mt, index) => {
      if (mt.days.length === 0) {
        newErrors[`meetingTime${index}`] = "At least one day must be selected"
      }

      const startHour = Number.parseInt(mt.startHour)
      const endHour = Number.parseInt(mt.endHour)
      const startMinutes =
        Number.parseInt(convertTo24Hour(mt.startHour, mt.startPeriod)) * 60 + Number.parseInt(mt.startMinute)
      const endMinutes = Number.parseInt(convertTo24Hour(mt.endHour, mt.endPeriod)) * 60 + Number.parseInt(mt.endMinute)

      if (startHour < 1 || startHour > 12) {
        newErrors[`startHour${index}`] = "Hour must be between 1-12"
      }

      if (endHour < 1 || endHour > 12) {
        newErrors[`endHour${index}`] = "Hour must be between 1-12"
      }

      if (startMinutes >= endMinutes) {
        newErrors[`time${index}`] = "End time must be after start time"
      }
    })

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (!validateForm()) {
      toast({
        title: "Validation Error",
        description: "Please fix the errors in the form",
        variant: "destructive",
      })
      return
    }

    setIsSubmitting(true)

    try {
      // Convert meeting times to the format expected by Course type
      const courseMeetingTimes: CourseMeetingTime[] = []

      for (const mt of meetingTimes) {
        if (mt.days.length === 0) continue

        courseMeetingTimes.push({
          days: mt.days,
          start_time: `${convertTo24Hour(mt.startHour, mt.startPeriod)}:${mt.startMinute}:00`,
          end_time: `${convertTo24Hour(mt.endHour, mt.endPeriod)}:${mt.endMinute}:00`,
        })
      }

      if (courseMeetingTimes.length === 0) {
        throw new Error("At least one meeting time with selected days is required")
      }

      // Create a single course with all meeting times
      const newCourse: Course = {
        id: crypto.randomUUID(),
        course_title: courseTitle,
        color: color,
        course_type: courseType || null,
        instructor: instructor || null,
        location: location || null,
        meeting_times: courseMeetingTimes,
      }

      addCourse(newCourse)

      toast({
        title: "Success",
        description: `${activeTab === "course" ? "Course" : "Event"} added successfully`,
      })

      setCourseTitle("")
      setColor("#CC99CC")
      setCourseType("")
      setInstructor("")
      setLocation("")
      setErrors({})
      setMeetingTimes([
        {
          id: crypto.randomUUID(),
          days: [],
          startHour: "12",
          startMinute: "00",
          startPeriod: "PM",
          endHour: "1",
          endMinute: "00",
          endPeriod: "PM",
        },
      ])

      onSuccess()
      onOpenChange(false)
    } catch (error) {
      console.error("[v0] Error adding course:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : `Failed to add ${activeTab}`,
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const setTimePreset = (meetingId: string, preset: "morning" | "afternoon" | "evening") => {
    const presets = {
      morning: {
        startHour: "9",
        startMinute: "00",
        startPeriod: "AM" as const,
        endHour: "10",
        endMinute: "30",
        endPeriod: "AM" as const,
      },
      afternoon: {
        startHour: "1",
        startMinute: "00",
        startPeriod: "PM" as const,
        endHour: "2",
        endMinute: "30",
        endPeriod: "PM" as const,
      },
      evening: {
        startHour: "6",
        startMinute: "00",
        startPeriod: "PM" as const,
        endHour: "7",
        endMinute: "30",
        endPeriod: "PM" as const,
      },
    }

    const updated = meetingTimes.map((mt) => (mt.id === meetingId ? { ...mt, ...presets[preset] } : mt))
    setMeetingTimes(updated)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto p-0 gap-0 bg-[var(--modal-bg)] border-[var(--modal-border)]">
        <DialogHeader className="bg-[var(--modal-surface)] text-[var(--modal-text)] p-4 rounded-t-lg flex flex-row items-center justify-between space-y-0 sticky top-0 z-10 border-b border-[var(--modal-border)]">
          <DialogTitle className="text-xl font-semibold">Add Item</DialogTitle>
          <button onClick={() => onOpenChange(false)} className="text-[var(--modal-text)] hover:text-[var(--modal-muted)] transition-colors">
            <X className="h-5 w-5" />
          </button>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 bg-[var(--modal-bg)]">
          {/* Tabs */}
          <div className="grid grid-cols-2 gap-0 mb-4">
            <button
              type="button"
              onClick={() => setActiveTab("course")}
              className={`py-3 text-center font-medium transition-colors rounded-l ${
                activeTab === "course" 
                  ? "bg-[var(--modal-accent)] text-white" 
                  : "bg-[var(--modal-surface2)] text-[var(--modal-muted)] hover:bg-[var(--modal-surface)]"
              }`}
            >
              Course
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("event")}
              className={`py-3 text-center font-medium transition-colors rounded-r ${
                activeTab === "event" 
                  ? "bg-[var(--modal-accent)] text-white" 
                  : "bg-[var(--modal-surface2)] text-[var(--modal-muted)] hover:bg-[var(--modal-surface)]"
              }`}
            >
              Event
            </button>
          </div>

          {/* Course Title */}
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <Label className="text-base font-semibold text-[var(--modal-text)] min-w-[100px]">
                {activeTab === "course" ? "Course Title" : "Event Title"}
              </Label>
              <Input
                value={courseTitle}
                onChange={(e) => {
                  setCourseTitle(e.target.value)
                  if (errors.courseTitle) setErrors({ ...errors, courseTitle: "" })
                }}
                placeholder="required"
                className={`flex-1 bg-[var(--modal-surface)] border-[var(--modal-border)] text-[var(--modal-text)] ${errors.courseTitle ? "border-red-500" : ""}`}
                required
              />
            </div>
            {errors.courseTitle && <p className="text-red-500 text-xs ml-[112px]">{errors.courseTitle}</p>}
          </div>

          {/* Color Picker with Presets */}
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <Label className="text-base font-semibold text-[var(--modal-text)] min-w-[100px]">Color</Label>
              <div className="flex items-center gap-2 flex-1">
                <div
                  className="w-10 h-10 rounded border-2 border-[var(--modal-border)] cursor-pointer hover:border-[var(--modal-accent)] transition-colors shadow-sm"
                  style={{ backgroundColor: color }}
                  onClick={() => document.getElementById("color-input")?.click()}
                />
                <Input
                  id="color-input"
                  type="text"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className="w-32 bg-[var(--modal-surface)] border-[var(--modal-border)] text-[var(--modal-text)]"
                  placeholder="#CC99CC"
                />
              </div>
            </div>
            <div className="ml-[112px] flex flex-wrap gap-2">
              {COLOR_PRESETS.map((preset) => (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() => setColor(preset.value)}
                  className="w-8 h-8 rounded border-2 border-[var(--modal-border)] hover:border-[var(--modal-accent)] transition-colors shadow-sm"
                  style={{ backgroundColor: preset.value }}
                  title={preset.name}
                />
              ))}
            </div>
          </div>

          {/* Meeting Times */}
          {meetingTimes.map((meetingTime, index) => (
            <div key={meetingTime.id} className="bg-[#4A7C7E] text-white p-4 rounded space-y-3 relative">
              <div className="flex items-center justify-between">
                <div className="font-semibold text-base">Meeting Time {index + 1}</div>
                {meetingTimes.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeMeetingTime(meetingTime.id)}
                    className="text-white hover:text-red-300 transition-colors"
                    title="Remove meeting time"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>

              {/* Days Checkboxes */}
              <div className="bg-[var(--modal-surface2)] p-3 rounded space-y-2">
                <div className="grid grid-cols-7 gap-2">
                  {DAYS.map((day) => (
                    <div key={day.value} className="flex flex-col items-center gap-1">
                      <Label className="text-xs text-[var(--modal-text)] font-semibold">{day.label}</Label>
                      <Checkbox
                        checked={meetingTime.days.includes(day.value)}
                        onCheckedChange={() => toggleDay(meetingTime.id, day.value)}
                        className="data-[state=checked]:bg-[var(--modal-accent)] data-[state=checked]:border-[var(--modal-accent)]"
                      />
                    </div>
                  ))}
                </div>
                {errors[`meetingTime${index}`] && (
                  <p className="text-red-500 text-xs">{errors[`meetingTime${index}`]}</p>
                )}

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setTimePreset(meetingTime.id, "morning")}
                    className="text-xs bg-[var(--modal-accent)] text-white px-2 py-1 rounded hover:bg-[var(--modal-accent-hover)] transition-colors"
                  >
                    Morning (9-10:30 AM)
                  </button>
                  <button
                    type="button"
                    onClick={() => setTimePreset(meetingTime.id, "afternoon")}
                    className="text-xs bg-[var(--modal-accent)] text-white px-2 py-1 rounded hover:bg-[var(--modal-accent-hover)] transition-colors"
                  >
                    Afternoon (1-2:30 PM)
                  </button>
                  <button
                    type="button"
                    onClick={() => setTimePreset(meetingTime.id, "evening")}
                    className="text-xs bg-[var(--modal-accent)] text-white px-2 py-1 rounded hover:bg-[var(--modal-accent-hover)] transition-colors"
                  >
                    Evening (6-7:30 PM)
                  </button>
                </div>

                {/* Start Time */}
                <div className="flex items-center gap-2 mt-3">
                  <Label className="text-sm text-[var(--modal-text)] font-semibold min-w-[80px]">Start Time</Label>
                  <Input
                    type="number"
                    min="1"
                    max="12"
                    value={meetingTime.startHour}
                    onChange={(e) => {
                      updateMeetingTime(meetingTime.id, "startHour", e.target.value)
                      if (errors[`startHour${index}`]) {
                        const newErrors = { ...errors }
                        delete newErrors[`startHour${index}`]
                        setErrors(newErrors)
                      }
                    }}
                    className={`w-16 text-center bg-[var(--modal-surface)] border-[var(--modal-border)] text-[var(--modal-text)] ${errors[`startHour${index}`] ? "border-red-500" : ""}`}
                  />
                  <span className="text-[var(--modal-text)] font-medium">:</span>
                  <select
                    value={meetingTime.startMinute}
                    onChange={(e) => updateMeetingTime(meetingTime.id, "startMinute", e.target.value)}
                    className="w-16 h-9 text-center border rounded-md bg-[var(--modal-surface)] border-[var(--modal-border)] text-[var(--modal-text)]"
                  >
                    <option value="00">00</option>
                    <option value="15">15</option>
                    <option value="30">30</option>
                    <option value="45">45</option>
                  </select>
                  <div className="flex gap-0 rounded overflow-hidden">
                    <button
                      type="button"
                      onClick={() => updateMeetingTime(meetingTime.id, "startPeriod", "AM")}
                      className={`px-3 py-1 text-sm font-medium transition-colors ${
                        meetingTime.startPeriod === "AM"
                          ? "bg-[var(--modal-accent)] text-white"
                          : "bg-[var(--modal-surface2)] text-[var(--modal-muted)] hover:bg-[var(--modal-surface)]"
                      }`}
                    >
                      AM
                    </button>
                    <button
                      type="button"
                      onClick={() => updateMeetingTime(meetingTime.id, "startPeriod", "PM")}
                      className={`px-3 py-1 text-sm font-medium transition-colors ${
                        meetingTime.startPeriod === "PM"
                          ? "bg-[var(--modal-accent)] text-white"
                          : "bg-[var(--modal-surface2)] text-[var(--modal-muted)] hover:bg-[var(--modal-surface)]"
                      }`}
                    >
                      PM
                    </button>
                  </div>
                </div>

                {/* End Time */}
                <div className="flex items-center gap-2 mt-2">
                  <Label className="text-sm text-[var(--modal-text)] font-semibold min-w-[80px]">End Time</Label>
                  <Input
                    type="number"
                    min="1"
                    max="12"
                    value={meetingTime.endHour}
                    onChange={(e) => {
                      updateMeetingTime(meetingTime.id, "endHour", e.target.value)
                      if (errors[`endHour${index}`]) {
                        const newErrors = { ...errors }
                        delete newErrors[`endHour${index}`]
                        setErrors(newErrors)
                      }
                    }}
                    className={`w-16 text-center bg-[var(--modal-surface)] border-[var(--modal-border)] text-[var(--modal-text)] ${errors[`endHour${index}`] ? "border-red-500" : ""}`}
                  />
                  <span className="text-[var(--modal-text)] font-medium">:</span>
                  <select
                    value={meetingTime.endMinute}
                    onChange={(e) => updateMeetingTime(meetingTime.id, "endMinute", e.target.value)}
                    className="w-16 h-9 text-center border rounded-md bg-[var(--modal-surface)] border-[var(--modal-border)] text-[var(--modal-text)]"
                  >
                    <option value="00">00</option>
                    <option value="15">15</option>
                    <option value="30">30</option>
                    <option value="45">45</option>
                  </select>
                  <div className="flex gap-0 rounded overflow-hidden">
                    <button
                      type="button"
                      onClick={() => updateMeetingTime(meetingTime.id, "endPeriod", "AM")}
                      className={`px-3 py-1 text-sm font-medium transition-colors ${
                        meetingTime.endPeriod === "AM"
                          ? "bg-[var(--modal-accent)] text-white"
                          : "bg-[var(--modal-surface2)] text-[var(--modal-muted)] hover:bg-[var(--modal-surface)]"
                      }`}
                    >
                      AM
                    </button>
                    <button
                      type="button"
                      onClick={() => updateMeetingTime(meetingTime.id, "endPeriod", "PM")}
                      className={`px-3 py-1 text-sm font-medium transition-colors ${
                        meetingTime.endPeriod === "PM"
                          ? "bg-[var(--modal-accent)] text-white"
                          : "bg-[var(--modal-surface2)] text-[var(--modal-muted)] hover:bg-[var(--modal-surface)]"
                      }`}
                    >
                      PM
                    </button>
                  </div>
                </div>
                {errors[`time${index}`] && <p className="text-red-500 text-xs">{errors[`time${index}`]}</p>}
              </div>
            </div>
          ))}

          {/* Add Another Meeting Time */}
          <Button
            type="button"
            onClick={addMeetingTime}
            variant="outline"
            className="w-full border-[var(--modal-accent)] text-[var(--modal-accent)] hover:bg-[var(--modal-accent)] hover:text-white bg-transparent gap-2"
          >
            <Plus className="h-4 w-4" />
            Add Another Meeting Time
          </Button>

          {/* Optional Fields */}
          <div className="flex items-center gap-3">
            <Label className="text-base font-semibold text-[var(--modal-text)] min-w-[100px]">
              {activeTab === "course" ? "Course Type" : "Event Type"}
            </Label>
            <Input
              value={courseType}
              onChange={(e) => setCourseType(e.target.value)}
              placeholder="optional (ex. Lab)"
              className="flex-1 bg-[var(--modal-surface)] border-[var(--modal-border)] text-[var(--modal-text)]"
            />
          </div>

          <div className="flex items-center gap-3">
            <Label className="text-base font-semibold text-[var(--modal-text)] min-w-[100px]">
              {activeTab === "course" ? "Instructor" : "Organizer"}
            </Label>
            <Input
              value={instructor}
              onChange={(e) => setInstructor(e.target.value)}
              placeholder="optional"
              className="flex-1 bg-[var(--modal-surface)] border-[var(--modal-border)] text-[var(--modal-text)]"
            />
          </div>

          <div className="flex items-center gap-3">
            <Label className="text-base font-semibold text-[var(--modal-text)] min-w-[100px]">Location</Label>
            <Input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="optional"
              className="flex-1 bg-[var(--modal-surface)] border-[var(--modal-border)] text-[var(--modal-text)]"
            />
          </div>

          {/* Submit Button */}
          <Button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-[var(--modal-accent)] hover:bg-[var(--modal-accent-hover)] text-white py-6 text-base font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? "Adding..." : `Add ${activeTab === "course" ? "Course" : "Event"}`}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
