"use client"

import { useState, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useToast } from "@/hooks/use-toast"
import { Calendar, Edit, Trash2, ImageIcon, Printer, Download, Upload, PlusSquare, Settings } from "lucide-react"
import { AddCourseDialog } from "@/components/add-course-dialog"
import { EditCourseDialog } from "@/components/edit-course-dialog"
import { WeeklyCalendarGrid } from "@/components/weekly-calendar-grid"
import { exportScheduleToPng } from "@/lib/exportScheduleToPng"
import {
  getCourses,
  saveCourses,
  deleteCourse as deleteCourseStorage,
  clearAllCourses,
  importCourses,
  getSettings,
  updateSettings,
} from "@/lib/storage/scheduleStorage"

export type MeetingTime = {
  days: string[]
  start_time: string
  end_time: string
}

export type Course = {
  id: string
  course_title: string
  color: string
  course_type: string | null
  instructor: string | null
  location: string | null
  meeting_times: MeetingTime[]
}

export function SchedulePlanner() {
  const [courses, setCourses] = useState<Course[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null)
  const [scheduleTitle, setScheduleTitle] = useState("Schedule Title")
  const { toast } = useToast()
  const scheduleRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    loadCourses()
    loadSettings()
  }, [])

  const loadCourses = () => {
    try {
      const loadedCourses = getCourses()
      setCourses(loadedCourses)
    } catch (error) {
      console.error("[Schedule] Failed to load courses:", error)
      toast({
        title: "Error",
        description: "Failed to load courses",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const loadSettings = () => {
    try {
      const settings = getSettings()
      if (settings.scheduleTitle) {
        setScheduleTitle(settings.scheduleTitle)
      }
    } catch (error) {
      console.error("[Schedule] Failed to load settings:", error)
    }
  }

  const saveTitleToStorage = (title: string) => {
    try {
      updateSettings({ scheduleTitle: title })
    } catch (error) {
      console.error("[Schedule] Failed to save title:", error)
    }
  }

  const handleCourseAdded = () => {
    loadCourses()
    setIsAddDialogOpen(false)
  }

  const handleCourseUpdated = () => {
    loadCourses()
    setIsEditDialogOpen(false)
    setSelectedCourse(null)
  }

  const handleEditCourse = (course: Course) => {
    setSelectedCourse(course)
    setIsEditDialogOpen(true)
  }

  const handleDeleteCourse = (courseId: string) => {
    try {
      deleteCourseStorage(courseId)
      toast({
        title: "Success",
        description: "Course deleted successfully",
      })
      loadCourses()
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete course",
        variant: "destructive",
      })
    }
  }

  const handleSaveImage = async () => {
    try {
      const el = document.getElementById("schedule-export-area")
      if (!el) {
        toast({
          title: "Schedule not found",
          description: "Could not find the schedule area to export.",
          variant: "destructive",
        })
        return
      }

      const dateStr = new Date().toISOString().split("T")[0]
      const safeTitle = scheduleTitle?.trim() || "schedule"
      const filename = `scheddor-${safeTitle}-${dateStr}.png`

      await exportScheduleToPng(el as HTMLElement, filename)

      toast({
        title: "Image saved",
        description: "Your schedule was downloaded as a PNG image.",
      })
    } catch (error) {
      console.error("[Schedule] Failed to save image:", error)
      toast({
        title: "Error",
        description: "Failed to save schedule as image",
        variant: "destructive",
      })
    }
  }

  const handlePrint = () => {
    window.print()
  }

  const handleExport = () => {
    try {
      const exportData = {
        version: 1,
        exportedAt: new Date().toISOString(),
        courses,
        settings: {
          scheduleTitle,
        },
      }
      const dataStr = JSON.stringify(exportData, null, 2)
      const dataBlob = new Blob([dataStr], { type: "application/json" })
      const url = URL.createObjectURL(dataBlob)
      const link = document.createElement("a")
      link.href = url
      link.download = `schedule-${new Date().toISOString().split("T")[0]}.json`
      link.click()
      URL.revokeObjectURL(url)
      toast({
        title: "Success",
        description: "Schedule exported successfully",
      })
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to export schedule",
        variant: "destructive",
      })
    }
  }

  const handleImport = () => {
    const input = document.createElement("input")
    input.type = "file"
    input.accept = ".json"
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0]
      if (!file) return

      const reader = new FileReader()
      reader.onload = (event) => {
        try {
          const imported = JSON.parse(event.target?.result as string)
          
          // Handle both old format (array of courses) and new format (object with courses array)
          let coursesToImport: Course[] = []
          if (Array.isArray(imported)) {
            coursesToImport = imported
          } else if (imported.courses && Array.isArray(imported.courses)) {
            coursesToImport = imported.courses
            // Also import settings if available
            if (imported.settings?.scheduleTitle) {
              setScheduleTitle(imported.settings.scheduleTitle)
              updateSettings({ scheduleTitle: imported.settings.scheduleTitle })
            }
          } else {
            throw new Error("Invalid file format")
          }

          importCourses(coursesToImport)
          toast({
            title: "Success",
            description: "Schedule imported successfully",
          })
          loadCourses()
        } catch (error) {
          console.error("[Schedule] Import error:", error)
          toast({
            title: "Error",
            description: error instanceof Error ? error.message : "Failed to import schedule",
            variant: "destructive",
          })
        }
      }
      reader.readAsText(file)
    }
    input.click()
  }

  const handleNewSchedule = () => {
    if (confirm("This will delete all current courses. Continue?")) {
      try {
        clearAllCourses()
        toast({
          title: "Success",
          description: "Schedule cleared successfully",
        })
        loadCourses()
        setScheduleTitle("Schedule Title")
        updateSettings({ scheduleTitle: "Schedule Title" })
      } catch (error) {
        toast({
          title: "Error",
          description: "Failed to clear schedule",
          variant: "destructive",
        })
      }
    }
  }

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-muted-foreground">Loading your schedule...</div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen bg-background">
      {/* Sidebar */}
      <aside className="w-80 border-r border-border bg-card p-6 flex flex-col gap-3">
        <div className="flex items-center gap-2 mb-6">
          <div className="text-2xl font-bold text-primary">Gizmoa</div>
        </div>

        <Button onClick={() => setIsAddDialogOpen(true)} variant="outline" className="justify-start gap-3 h-12">
          <PlusSquare className="h-5 w-5" />
          <span>Add Item</span>
        </Button>

        <Button
          onClick={() => {
            if (courses.length > 0) {
              handleEditCourse(courses[0])
            } else {
              toast({
                title: "No courses",
                description: "Add a course first",
              })
            }
          }}
          variant="outline"
          className="justify-start gap-3 h-12"
        >
          <Edit className="h-5 w-5" />
          <span>Edit Item</span>
        </Button>

        <Button
          onClick={() => {
            if (courses.length > 0) {
              handleDeleteCourse(courses[0].id)
            } else {
              toast({
                title: "No courses",
                description: "Add a course first",
              })
            }
          }}
          variant="outline"
          className="justify-start gap-3 h-12"
        >
          <Trash2 className="h-5 w-5" />
          <span>Delete Item</span>
        </Button>

        <Button onClick={handleSaveImage} variant="outline" className="justify-start gap-3 h-12 bg-transparent">
          <ImageIcon className="h-5 w-5" />
          <span>Save Image</span>
        </Button>

        <Button onClick={handlePrint} variant="outline" className="justify-start gap-3 h-12 bg-transparent">
          <Printer className="h-5 w-5" />
          <span>Print</span>
        </Button>

        <Button onClick={handleExport} variant="outline" className="justify-start gap-3 h-12 bg-transparent">
          <Download className="h-5 w-5" />
          <span>Export</span>
        </Button>

        <Button onClick={handleImport} variant="outline" className="justify-start gap-3 h-12 bg-transparent">
          <Upload className="h-5 w-5" />
          <span>Import</span>
        </Button>

        <Button onClick={handleNewSchedule} variant="outline" className="justify-start gap-3 h-12 bg-transparent">
          <Calendar className="h-5 w-5" />
          <span>New Schedule</span>
        </Button>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col">
        {/* Header */}
        <header className="border-b border-border bg-card px-6 py-4 flex items-center justify-between">
          <Input
            value={scheduleTitle}
            onChange={(e) => {
              const newTitle = e.target.value
              setScheduleTitle(newTitle)
              saveTitleToStorage(newTitle)
            }}
            className="max-w-md text-center"
            placeholder="Schedule Title"
          />
          <Button variant="outline" size="icon">
            <Settings className="h-5 w-5" />
          </Button>
        </header>

        {/* Calendar Grid */}
        <div
          id="schedule-export-area"
          ref={scheduleRef}
          className="flex-1 overflow-auto p-6"
          style={{ backgroundColor: "#020617" }}
        >
          <WeeklyCalendarGrid courses={courses} onEditCourse={handleEditCourse} onDeleteCourse={handleDeleteCourse} />
        </div>
      </main>

      <AddCourseDialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen} onSuccess={handleCourseAdded} />
      {selectedCourse && (
        <EditCourseDialog
          open={isEditDialogOpen}
          onOpenChange={setIsEditDialogOpen}
          onSuccess={handleCourseUpdated}
          course={selectedCourse}
        />
      )}
    </div>
  )
}
