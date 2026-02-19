"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import type { CourseOption, ScheduleResult, Section } from "@/lib/types/schedule"
import { scheduleResultToCoursesWithOptions } from "@/lib/mappers/scheduleResultToCourses"
import { importCourses, createSchedule, setActiveSchedule, importCoursesIntoSchedule, loadScheduleData } from "@/lib/storage/scheduleStorage"
import { saveGeneratedSchedule } from "@/lib/storage/generatedSchedulesStorage"
import type { Course } from "./schedule-planner"
import { ChevronDown, ChevronUp } from "lucide-react"

type MyADAScheduleDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
  initialCourseOptionsJson?: string
}

/**
 * Format time from "HH:MM" to "H:MM AM/PM"
 */
function formatTime(time: string): string {
  const [hours, minutes] = time.split(":")
  const hour = Number.parseInt(hours)
  const period = hour >= 12 ? "PM" : "AM"
  const displayHour = hour > 12 ? hour - 12 : hour === 0 ? 12 : hour
  return `${displayHour}:${minutes}${period}`
}

/**
 * Format meeting times for display
 */
function formatMeetingTimes(section: Section): string {
  if (section.meeting_times.length === 0) {
    return "TBA"
  }

  return section.meeting_times
    .map((mt) => {
      const days = mt.days.join(", ")
      const time = `${formatTime(mt.start_time)}-${formatTime(mt.end_time)}`
      return `${days} ${time}`
    })
    .join("; ")
}

/**
 * Extract subject and number from courseId or title
 * e.g., "cs101" -> "CS 101", "CS 101 - Intro" -> "CS 101"
 */
function extractSubjectNumber(courseId?: string, title?: string): string {
  // Try courseId first (might be "cs101" or "cs-101")
  if (courseId) {
    const match = courseId.match(/^([a-z]+)[\s\-]?(\d+)/i)
    if (match) {
      return `${match[1].toUpperCase()} ${match[2]}`
    }
  }

  // Try title (might be "CS 101 - Introduction to Computer Science")
  if (title) {
    const match = title.match(/^([A-Z]{2,4})\s+(\d+)/)
    if (match) {
      return `${match[1]} ${match[2]}`
    }
    // If title doesn't match, return first part before dash
    const beforeDash = title.split(" - ")[0].trim()
    if (beforeDash) return beforeDash
  }

  return "Unknown"
}

/**
 * Format section for display: "SUBJ NUM - CRN - days/time - instructor"
 */
function formatSection(section: Section, courseTitle?: string, courseId?: string): string {
  const parts: string[] = []

  // Subject and number
  const subjectNum = extractSubjectNumber(courseId, courseTitle)
  parts.push(subjectNum)

  // CRN
  parts.push(section.crn)

  // Days/time
  const meetingTimeStr = formatMeetingTimes(section)
  parts.push(meetingTimeStr)

  // Instructor
  if (section.instructor) {
    parts.push(section.instructor)
  }

  return parts.join(" - ")
}

export function MyADAScheduleDialog({ open, onOpenChange, onSuccess, initialCourseOptionsJson }: MyADAScheduleDialogProps) {
  const [courseOptionsJson, setCourseOptionsJson] = useState(initialCourseOptionsJson || "")
  const [minimizeGaps, setMinimizeGaps] = useState(false)
  const [noMorningBefore, setNoMorningBefore] = useState("")
  const [preferFreeDay, setPreferFreeDay] = useState<string | undefined>(undefined)
  const [preferMorning, setPreferMorning] = useState(false)
  const [preferMidday, setPreferMidday] = useState(false)
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [schedules, setSchedules] = useState<ScheduleResult[]>([])
  const [isGenerating, setIsGenerating] = useState(false)
  const [currentCourseOptions, setCurrentCourseOptions] = useState<CourseOption[]>([])
  const { toast } = useToast()

  // Update textarea when initialCourseOptionsJson prop changes
  useEffect(() => {
    if (initialCourseOptionsJson && open) {
      setCourseOptionsJson(initialCourseOptionsJson)
    }
  }, [initialCourseOptionsJson, open])

  const handleGenerate = async () => {
    try {
      let courseOptions: CourseOption[]

      // Parse CourseOptions from JSON if provided
      if (courseOptionsJson.trim()) {
        try {
          const parsed = JSON.parse(courseOptionsJson)
          if (Array.isArray(parsed)) {
            courseOptions = parsed
          } else if (parsed.courseOptions && Array.isArray(parsed.courseOptions)) {
            courseOptions = parsed.courseOptions
          } else {
            toast({
              title: "Invalid JSON",
              description: "JSON must be an array of CourseOptions or { courseOptions: [...] }",
              variant: "destructive",
            })
            return
          }
        } catch (error) {
          toast({
            title: "Invalid JSON",
            description: error instanceof Error ? error.message : "Failed to parse JSON",
            variant: "destructive",
          })
          return
        }
      } else {
        toast({
          title: "No data",
          description: "Please paste CourseOptions JSON or use the Chrome extension",
          variant: "destructive",
        })
        return
      }

      if (courseOptions.length === 0) {
        toast({
          title: "No courses",
          description: "CourseOptions array is empty",
          variant: "destructive",
        })
        return
      }

      setIsGenerating(true)
      setCurrentCourseOptions(courseOptions)

      // Build preferences object
      const preferences: {
        minimizeGaps?: boolean
        noMorningBefore?: string
        preferFreeDay?: "Mon" | "Tue" | "Wed" | "Thu" | "Fri" | "Sat" | "Sun"
        preferMorning?: boolean
        preferMidday?: boolean
      } = {}

      if (minimizeGaps) {
        preferences.minimizeGaps = true
      }

      if (noMorningBefore.trim()) {
        preferences.noMorningBefore = noMorningBefore.trim()
      }

      if (preferFreeDay) {
        preferences.preferFreeDay = preferFreeDay as "Mon" | "Tue" | "Wed" | "Thu" | "Fri" | "Sat" | "Sun"
      }

      if (preferMorning) {
        preferences.preferMorning = true
      }

      if (preferMidday) {
        preferences.preferMidday = true
      }

      // Call API
      const response = await fetch("/api/schedules/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          courseOptions,
          preferences: Object.keys(preferences).length > 0 ? preferences : undefined,
          topN: 10,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || `Error ${response.status}: ${response.statusText}`)
      }

      const generatedSchedules = data.schedules || []
      setSchedules(generatedSchedules)

      // Save to localStorage
      if (generatedSchedules.length > 0) {
        saveGeneratedSchedule(preferences, generatedSchedules)
      }

      toast({
        title: "Success",
        description: `Generated ${generatedSchedules.length} schedule options`,
      })
    } catch (error) {
      console.error("[MyADAScheduleDialog] Generate error:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to generate schedules",
        variant: "destructive",
      })
    } finally {
      setIsGenerating(false)
    }
  }

  const handleUseSchedule = (scheduleResult: ScheduleResult) => {
    try {
      // Convert ScheduleResult to Course[]
      const courses = scheduleResultToCoursesWithOptions(scheduleResult, currentCourseOptions)

      // TEMPORARY DEBUG: Log sample course after conversion
      if (courses.length > 0) {
        const sampleCourse = courses[0]
        console.log("[DEBUG] Sample course after conversion:", {
          id: sampleCourse.id,
          title: sampleCourse.course_title,
          meeting_times_count: sampleCourse.meeting_times.length,
          first_meeting: sampleCourse.meeting_times[0] ? {
            days: sampleCourse.meeting_times[0].days,
            start: sampleCourse.meeting_times[0].start_time,
            end: sampleCourse.meeting_times[0].end_time,
          } : null,
        })
      }

      // Generate schedule name
      const now = new Date()
      const timeStr = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      const scheduleName = `Generated • ${courses.length} course${courses.length !== 1 ? "s" : ""} • ${timeStr}`

      // Create new schedule
      const newSchedule = createSchedule(scheduleName)

      // Import courses into the new schedule
      importCoursesIntoSchedule(newSchedule.id, courses)

      // TEMPORARY DEBUG: Verify courses were saved
      const data = loadScheduleData()
      const savedSchedule = data.schedules.find((s) => s.id === newSchedule.id)
      console.log("[DEBUG] After importCoursesIntoSchedule:", {
        scheduleId: newSchedule.id,
        coursesCount: savedSchedule?.courses.length || 0,
        firstCourse: savedSchedule?.courses[0] ? {
          id: savedSchedule.courses[0].id,
          title: savedSchedule.courses[0].course_title,
          meeting_times_count: savedSchedule.courses[0].meeting_times.length,
        } : null,
      })

      // Set as active schedule
      setActiveSchedule(newSchedule.id)

      toast({
        title: "Success",
        description: `Saved as new schedule: ${scheduleName}`,
      })

      // Close dialog and refresh
      onOpenChange(false)
      onSuccess()
    } catch (error) {
      console.error("[MyADAScheduleDialog] Import error:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to import schedule",
        variant: "destructive",
      })
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto p-0 gap-0 bg-[var(--modal-bg)] border-[var(--modal-border)]">
        <DialogHeader className="bg-[var(--modal-surface)] text-[var(--modal-text)] p-4 rounded-t-lg flex flex-row items-center justify-between space-y-0 sticky top-0 z-10 border-b border-[var(--modal-border)]">
          <DialogTitle className="text-xl font-semibold">Generate Schedule</DialogTitle>
        </DialogHeader>

        <div className="p-6 space-y-6">
          {/* Preferences */}
          <div className="space-y-4">
            <Label className="text-lg">Preferences</Label>

            <div className="space-y-2">
              <Label htmlFor="no-morning-before">Start classes after (HH:MM)</Label>
              <Input
                id="no-morning-before"
                type="text"
                placeholder="09:00"
                value={noMorningBefore}
                onChange={(e) => setNoMorningBefore(e.target.value)}
                className="max-w-32"
              />
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="minimize-gaps"
                checked={minimizeGaps}
                onCheckedChange={(checked) => setMinimizeGaps(checked === true)}
              />
              <Label htmlFor="minimize-gaps" className="font-normal cursor-pointer">
                Minimize gaps
              </Label>
            </div>

            <div className="space-y-2">
              <Label htmlFor="prefer-free-day">Prefer free day</Label>
              <Select value={preferFreeDay ?? "none"} onValueChange={(v) => setPreferFreeDay(v === "none" ? undefined : v)}>
                <SelectTrigger id="prefer-free-day" className="max-w-48">
                  <SelectValue placeholder="None" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  <SelectItem value="Mon">Monday</SelectItem>
                  <SelectItem value="Tue">Tuesday</SelectItem>
                  <SelectItem value="Wed">Wednesday</SelectItem>
                  <SelectItem value="Thu">Thursday</SelectItem>
                  <SelectItem value="Fri">Friday</SelectItem>
                  <SelectItem value="Sat">Saturday</SelectItem>
                  <SelectItem value="Sun">Sunday</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Time preference</Label>
              <div className="flex flex-col space-y-2">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="prefer-morning"
                    checked={preferMorning}
                    disabled={preferMidday}
                    onCheckedChange={(checked) => {
                      if (checked) {
                        setPreferMorning(true)
                        setPreferMidday(false)
                      } else {
                        setPreferMorning(false)
                      }
                    }}
                  />
                  <Label htmlFor="prefer-morning" className="font-normal cursor-pointer">
                    Prefer morning (before 12:00)
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="prefer-midday"
                    checked={preferMidday}
                    disabled={preferMorning}
                    onCheckedChange={(checked) => {
                      if (checked) {
                        setPreferMidday(true)
                        setPreferMorning(false)
                      } else {
                        setPreferMidday(false)
                      }
                    }}
                  />
                  <Label htmlFor="prefer-midday" className="font-normal cursor-pointer">
                    Prefer midday (11:00-15:00)
                  </Label>
                </div>
              </div>
            </div>
          </div>

          {/* Advanced / Debug Section */}
          <div className="border rounded-lg" style={{ borderColor: "var(--grid-border)" }}>
            <button
              type="button"
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="w-full flex items-center justify-between p-4 hover:bg-accent transition-colors"
            >
              <Label className="text-sm font-medium cursor-pointer">Advanced / Debug</Label>
              {showAdvanced ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
            {showAdvanced && (
              <div className="p-4 pt-0 space-y-2 border-t" style={{ borderColor: "var(--grid-border)" }}>
                <Label htmlFor="course-options-json">CourseOptions JSON</Label>
                <Textarea
                  id="course-options-json"
                  placeholder='Paste CourseOptions JSON here, e.g. [{"courseId": "cs101", "title": "Intro to CS", "sections": [...]}]'
                  value={courseOptionsJson}
                  onChange={(e) => setCourseOptionsJson(e.target.value)}
                  className="min-h-32 font-mono text-xs"
                />
                <div className="text-xs text-muted-foreground">
                  Use the Chrome extension to import from MyADA, or paste CourseOptions JSON directly.
                </div>
              </div>
            )}
          </div>

          {/* Generate Button */}
          <Button onClick={handleGenerate} disabled={isGenerating} className="w-full">
            {isGenerating ? "Generating..." : "Generate"}
          </Button>

          {/* Results */}
          {schedules.length > 0 && (
            <div className="space-y-4">
              <Label className="text-lg">Generated Schedules (Top 10)</Label>
              <div className="space-y-4">
                {schedules.map((schedule, idx) => {
                  // Find course title and courseId for each section
                  const sectionInfo = schedule.selectedSections.map((section) => {
                    const courseOption = currentCourseOptions.find((co) =>
                      co.sections.some((s) => s.sectionId === section.sectionId)
                    )
                    return {
                      section,
                      courseTitle: courseOption?.title,
                      courseId: courseOption?.courseId,
                    }
                  })

                  return (
                    <div
                      key={idx}
                      className="border rounded-lg p-4 space-y-3 bg-card"
                      style={{ borderColor: "var(--grid-border)" }}
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="font-semibold">Schedule {idx + 1}</div>
                          <div className="text-sm text-muted-foreground">Score: {schedule.score}</div>
                        </div>
                        <Button size="sm" onClick={() => handleUseSchedule(schedule)}>
                          Use this schedule
                        </Button>
                      </div>

                      <div className="text-sm">
                        <div className="font-medium mb-2">Reasons:</div>
                        <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                          {schedule.reasons.map((reason, rIdx) => (
                            <li key={rIdx}>{reason}</li>
                          ))}
                        </ul>
                      </div>

                      <div className="text-sm">
                        <div className="font-medium mb-2">Sections:</div>
                        <ul className="space-y-2">
                          {sectionInfo.map(({ section, courseTitle, courseId }, sIdx) => (
                            <li key={sIdx} className="text-muted-foreground">
                              {formatSection(section, courseTitle, courseId)}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

