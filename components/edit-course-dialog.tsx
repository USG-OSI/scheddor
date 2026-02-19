"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useToast } from "@/hooks/use-toast"
import { updateCourse } from "@/lib/storage/scheduleStorage"
import type { Course, MeetingTime as CourseMeetingTime } from "@/components/schedule-planner"
import { Checkbox } from "@/components/ui/checkbox"
import { Plus, Trash2, X } from "lucide-react"

type EditCourseDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
  course: Course
}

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

const DAYS = [
  { value: "Mon", label: "Mon" },
  { value: "Tues", label: "Tues" },
  { value: "Wed", label: "Wed" },
  { value: "Thurs", label: "Thurs" },
  { value: "Fri", label: "Fri" },
  { value: "Sat", label: "Sat" },
  { value: "Sun", label: "Sun" },
]

type MeetingTime = {
  id: string
  days: string[]
  startHour: string
  startMinute: string
  startPeriod: "AM" | "PM"
  endHour: string
  endMinute: string
  endPeriod: "AM" | "PM"
}

export function EditCourseDialog({ open, onOpenChange, onSuccess, course }: EditCourseDialogProps) {
  const [formData, setFormData] = useState({
    course_title: course.course_title,
    instructor: course.instructor || "",
    location: course.location || "",
    color: course.color,
    course_type: course.course_type || "",
  })
  const [meetingTimes, setMeetingTimes] = useState<MeetingTime[]>([])
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isLoading, setIsLoading] = useState(false)
  const { toast } = useToast()

  const convertFrom24Hour = (hour24: string): { hour: string; period: "AM" | "PM" } => {
    let h = Number.parseInt(hour24)
    let period: "AM" | "PM" = "AM"
    if (h === 0) {
      h = 12
      period = "AM"
    } else if (h === 12) {
      period = "PM"
    } else if (h > 12) {
      h = h - 12
      period = "PM"
    }
    return { hour: h.toString(), period }
  }

  const convertTo24Hour = (hour: string, period: "AM" | "PM") => {
    let h = Number.parseInt(hour)
    if (period === "PM" && h !== 12) h += 12
    if (period === "AM" && h === 12) h = 0
    return h.toString().padStart(2, "0")
  }

  useEffect(() => {
    setFormData({
      course_title: course.course_title,
      instructor: course.instructor || "",
      location: course.location || "",
      color: course.color,
      course_type: course.course_type || "",
    })

    if (course.meeting_times && course.meeting_times.length > 0) {
      const mapped: MeetingTime[] = course.meeting_times.map((mt) => {
        const [startHour24, startMinute] = mt.start_time.split(":")
        const [endHour24, endMinute] = mt.end_time.split(":")
        const { hour: startHour, period: startPeriod } = convertFrom24Hour(startHour24)
        const { hour: endHour, period: endPeriod } = convertFrom24Hour(endHour24)
        return {
          id: crypto.randomUUID(),
          days: mt.days,
          startHour,
          startMinute,
          startPeriod,
          endHour,
          endMinute,
          endPeriod,
        }
      })
      setMeetingTimes(mapped)
    } else {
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
    }
  }, [course])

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

  const validateForm = () => {
    const newErrors: Record<string, string> = {}

    if (!formData.course_title.trim()) {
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
    setIsLoading(true)

    try {
      if (!validateForm()) {
        toast({
          title: "Validation Error",
          description: "Please fix the errors in the form",
          variant: "destructive",
        })
        setIsLoading(false)
        return
      }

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

      updateCourse(course.id, {
        course_title: formData.course_title.trim(),
        instructor: formData.instructor.trim() || null,
        location: formData.location.trim() || null,
        color: formData.color,
        course_type: formData.course_type.trim() || null,
        meeting_times: courseMeetingTimes,
      })

      toast({
        title: "Success",
        description: "Course updated successfully",
      })
      onSuccess()
    } catch (error) {
      console.error("[EditCourseDialog] Error updating course:", error)
      toast({
        title: "Error",
        description: "Failed to update course",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto p-0 gap-0 bg-[var(--modal-bg)] border-[var(--modal-border)]">
        <DialogHeader className="bg-[var(--modal-surface)] text-[var(--modal-text)] p-4 rounded-t-lg flex flex-row items-center justify-between space-y-0 sticky top-0 z-10 border-b border-[var(--modal-border)]">
          <DialogTitle className="text-xl font-semibold">Edit Item</DialogTitle>
          <button onClick={() => onOpenChange(false)} className="text-[var(--modal-text)] hover:text-[var(--modal-muted)] transition-colors">
            <X className="h-5 w-5" />
          </button>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4 px-6 bg-[var(--modal-bg)]">
            <div className="space-y-1">
              <Label htmlFor="course_title" className="text-[var(--modal-text)]">Course Title *</Label>
              <Input
                id="course_title"
                value={formData.course_title}
                onChange={(e) => setFormData({ ...formData, course_title: e.target.value })}
                placeholder="Introduction to Computer Science"
                className={`bg-[var(--modal-surface)] border-[var(--modal-border)] text-[var(--modal-text)] ${errors.courseTitle ? "border-red-500" : ""}`}
                required
              />
              {errors.courseTitle && <p className="text-red-500 text-xs">{errors.courseTitle}</p>}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="instructor" className="text-[var(--modal-text)]">Instructor</Label>
                <Input
                  id="instructor"
                  value={formData.instructor}
                  onChange={(e) => setFormData({ ...formData, instructor: e.target.value })}
                  placeholder="Dr. Smith (optional)"
                  className="bg-[var(--modal-surface)] border-[var(--modal-border)] text-[var(--modal-text)]"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="location" className="text-[var(--modal-text)]">Location</Label>
                <Input
                  id="location"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  placeholder="Room 101 (optional)"
                  className="bg-[var(--modal-surface)] border-[var(--modal-border)] text-[var(--modal-text)]"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="course_type" className="text-[var(--modal-text)]">Course Type</Label>
              <Input
                id="course_type"
                value={formData.course_type}
                onChange={(e) => setFormData({ ...formData, course_type: e.target.value })}
                placeholder="Lab, Lecture, etc. (optional)"
                className="bg-[var(--modal-surface)] border-[var(--modal-border)] text-[var(--modal-text)]"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="color" className="text-[var(--modal-text)]">Color *</Label>
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded border-2 border-[var(--modal-border)] cursor-pointer hover:border-[var(--modal-accent)] transition-colors shadow-sm"
                  style={{ backgroundColor: formData.color }}
                  onClick={() => document.getElementById("color-input")?.click()}
                />
                <Input
                  id="color-input"
                  type="text"
                  value={formData.color}
                  onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                  className="flex-1 bg-[var(--modal-surface)] border-[var(--modal-border)] text-[var(--modal-text)]"
                  placeholder="#CC99CC"
                />
              </div>
              <div className="flex flex-wrap gap-2 mt-2">
                {COLOR_PRESETS.map((preset) => (
                  <button
                    key={preset.value}
                    type="button"
                    onClick={() => setFormData({ ...formData, color: preset.value })}
                    className="w-8 h-8 rounded border-2 border-[var(--modal-border)] hover:border-[var(--modal-accent)] transition-colors shadow-sm"
                    style={{ backgroundColor: preset.value }}
                    title={preset.name}
                  />
                ))}
              </div>
            </div>
            {/* Meeting Times (same UI as Add Item dialog) */}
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

            <Button
              type="button"
              onClick={addMeetingTime}
              variant="outline"
              className="w-full border-[var(--modal-accent)] text-[var(--modal-accent)] hover:bg-[var(--modal-accent)] hover:text-white bg-transparent gap-2"
            >
              <Plus className="h-4 w-4" />
              Add Another Meeting Time
            </Button>
          </div>
          <DialogFooter className="bg-[var(--modal-bg)] border-t border-[var(--modal-border)] px-6 py-4">
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => onOpenChange(false)}
              className="border-[var(--modal-border)] text-[var(--modal-text)] hover:bg-[var(--modal-surface)]"
            >
              Cancel
            </Button>
            <Button 
              type="submit" 
              disabled={isLoading}
              className="bg-[var(--modal-accent)] hover:bg-[var(--modal-accent-hover)] text-white"
            >
              {isLoading ? "Updating..." : "Update Course"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
