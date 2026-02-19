"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { useToast } from "@/hooks/use-toast"
import type { ScheduleResult, Section } from "@/lib/types/schedule"
import { scheduleResultToCoursesWithOptions } from "@/lib/mappers/scheduleResultToCourses"
import { createSchedule, setActiveSchedule, importCoursesIntoSchedule } from "@/lib/storage/scheduleStorage"
import type { Course } from "./schedule-planner"
import {
  getGeneratedSchedules,
  deleteGeneratedSchedule,
  clearAllGeneratedSchedules,
  type GeneratedScheduleEntry,
} from "@/lib/storage/generatedSchedulesStorage"
import { Trash2, X } from "lucide-react"

type GeneratedSchedulesDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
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
 */
function extractSubjectNumber(courseId?: string, title?: string): string {
  if (courseId) {
    const match = courseId.match(/^([a-z]+)[\s\-]?(\d+)/i)
    if (match) {
      return `${match[1].toUpperCase()} ${match[2]}`
    }
  }

  if (title) {
    const match = title.match(/^([A-Z]{2,4})\s+(\d+)/)
    if (match) {
      return `${match[1]} ${match[2]}`
    }
    const beforeDash = title.split(" - ")[0].trim()
    if (beforeDash) return beforeDash
  }

  return "Unknown"
}

/**
 * Format section for display
 */
function formatSection(section: Section, courseTitle?: string, courseId?: string): string {
  const parts: string[] = []

  const subjectNum = extractSubjectNumber(courseId, courseTitle)
  parts.push(subjectNum)

  parts.push(section.crn)

  const meetingTimeStr = formatMeetingTimes(section)
  parts.push(meetingTimeStr)

  if (section.instructor) {
    parts.push(section.instructor)
  }

  return parts.join(" - ")
}

/**
 * Format preferences summary
 */
function formatPreferencesSummary(prefs: GeneratedScheduleEntry["preferences"]): string {
  const parts: string[] = []
  if (prefs.minimizeGaps) parts.push("Min gaps")
  if (prefs.noMorningBefore) parts.push(`No before ${prefs.noMorningBefore}`)
  if (prefs.preferFreeDay) parts.push(`Free ${prefs.preferFreeDay}`)
  if (prefs.preferMorning) parts.push("Morning")
  if (prefs.preferMidday) parts.push("Midday")
  return parts.length > 0 ? parts.join(", ") : "Default"
}

export function GeneratedSchedulesDialog({ open, onOpenChange, onSuccess }: GeneratedSchedulesDialogProps) {
  const [entries, setEntries] = useState<GeneratedScheduleEntry[]>([])
  const [selectedEntry, setSelectedEntry] = useState<GeneratedScheduleEntry | null>(null)
  const { toast } = useToast()

  useEffect(() => {
    if (open) {
      const loaded = getGeneratedSchedules()
      setEntries(loaded.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()))
      setSelectedEntry(null)
    }
  }, [open])

  const handleUseSchedule = async (schedule: ScheduleResult, entry: GeneratedScheduleEntry) => {
    try {
      // We need courseOptions to map sections back to courses
      // For now, we'll create a minimal mapping from the sections
      // This is a limitation - we should store courseOptions with each entry
      // But for MVP, we'll work with what we have
      const courses = scheduleResultToCoursesWithOptions(schedule, [])

      // Generate schedule name
      const now = new Date()
      const timeStr = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      const scheduleName = `Generated • ${courses.length} course${courses.length !== 1 ? "s" : ""} • ${timeStr}`

      // Create new schedule
      const newSchedule = createSchedule(scheduleName)

      // Import courses into the new schedule
      importCoursesIntoSchedule(newSchedule.id, courses)

      // Set as active schedule
      setActiveSchedule(newSchedule.id)

      toast({
        title: "Success",
        description: `Saved as new schedule: ${scheduleName}`,
      })

      onSuccess()
      onOpenChange(false)
    } catch (error) {
      console.error("[GeneratedSchedules] Failed to import schedule:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to import schedule",
        variant: "destructive",
      })
    }
  }

  const handleDelete = (id: string) => {
    if (deleteGeneratedSchedule(id)) {
      const updated = entries.filter((e) => e.id !== id)
      setEntries(updated)
      if (selectedEntry?.id === id) {
        setSelectedEntry(null)
      }
      toast({
        title: "Deleted",
        description: "Generated schedule entry has been deleted.",
      })
    } else {
      toast({
        title: "Error",
        description: "Failed to delete entry",
        variant: "destructive",
      })
    }
  }

  const handleClearAll = () => {
    if (entries.length === 0) return
    if (confirm(`Are you sure you want to delete all ${entries.length} generated schedule entries?`)) {
      clearAllGeneratedSchedules()
      setEntries([])
      setSelectedEntry(null)
      toast({
        title: "Cleared",
        description: "All generated schedule entries have been deleted.",
      })
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto p-0 gap-0 bg-[var(--modal-bg)] border-[var(--modal-border)]">
        <DialogHeader className="bg-[var(--modal-surface)] text-[var(--modal-text)] p-4 rounded-t-lg flex flex-row items-center justify-between space-y-0 sticky top-0 z-10 border-b border-[var(--modal-border)]">
          <DialogTitle className="text-xl font-semibold">Generated Schedules</DialogTitle>
        </DialogHeader>

        <div className="p-6 space-y-6">
          {entries.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <p>No generated schedules yet.</p>
              <p className="text-sm mt-2">Generate schedules using the "Generate Schedule" button.</p>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <div className="text-sm text-muted-foreground">{entries.length} saved {entries.length === 1 ? "entry" : "entries"}</div>
                <Button variant="outline" size="sm" onClick={handleClearAll}>
                  Clear All
                </Button>
              </div>

              {!selectedEntry ? (
                <div className="space-y-2">
                  {entries.map((entry) => {
                    const date = new Date(entry.createdAt)
                    const dateStr = date.toLocaleDateString()
                    const timeStr = date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })

                    return (
                      <div
                        key={entry.id}
                        className="border rounded-lg p-4 space-y-2 bg-card cursor-pointer hover:bg-accent transition-colors"
                        style={{ borderColor: "var(--grid-border)" }}
                        onClick={() => setSelectedEntry(entry)}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="font-semibold">{entry.name}</div>
                            <div className="text-sm text-muted-foreground">
                              {dateStr} at {timeStr}
                            </div>
                            <div className="text-sm text-muted-foreground mt-1">
                              Preferences: {formatPreferencesSummary(entry.preferences)}
                            </div>
                            <div className="text-sm text-muted-foreground">
                              {entry.results.length} schedule{entry.results.length !== 1 ? "s" : ""} generated
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={(e) => {
                              e.stopPropagation()
                              handleDelete(entry.id)
                            }}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Button variant="ghost" size="sm" onClick={() => setSelectedEntry(null)}>
                      ← Back
                    </Button>
                    <div className="text-sm text-muted-foreground">
                      {selectedEntry.name} • {new Date(selectedEntry.createdAt).toLocaleString()}
                    </div>
                  </div>

                  <div className="space-y-4">
                    {selectedEntry.results.map((schedule, idx) => (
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
                          <Button size="sm" onClick={() => handleUseSchedule(schedule, selectedEntry)}>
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
                            {schedule.selectedSections.map((section, sIdx) => (
                              <li key={sIdx} className="text-muted-foreground">
                                {formatSection(section)}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

