"use client"

import { useState, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useToast } from "@/hooks/use-toast"
import { Calendar, Edit, Trash2, ImageIcon, Printer, Download, Upload, PlusSquare, Settings, List, Menu, X, Sparkles } from "lucide-react"
import { AddCourseDialog } from "@/components/add-course-dialog"
import { EditCourseDialog } from "@/components/edit-course-dialog"
import { WeeklyCalendarGrid } from "@/components/weekly-calendar-grid"
import { SettingsDialog } from "@/components/settings-dialog"
import { MyADAScheduleDialog } from "@/components/myada-schedule-dialog"
import { GeneratedSchedulesDialog } from "@/components/generated-schedules-dialog"
import { exportScheduleToPng } from "@/lib/exportScheduleToPng"
import {
  getCourses,
  deleteCourse as deleteCourseStorage,
  importCourses,
  getSettings,
  updateSettings,
  getAllSchedules,
  createSchedule,
  setActiveSchedule,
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
  const [isSettingsDialogOpen, setIsSettingsDialogOpen] = useState(false)
  const [isMyADADialogOpen, setIsMyADADialogOpen] = useState(false)
  const [isGeneratedSchedulesDialogOpen, setIsGeneratedSchedulesDialogOpen] = useState(false)
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null)
  const [scheduleTitle, setScheduleTitle] = useState("Schedule Title")
  const [availableSchedules, setAvailableSchedules] = useState<Array<{ id: string; title: string }>>([])
  const [showScheduleList, setShowScheduleList] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [settingsKey, setSettingsKey] = useState(0) // Force grid re-render when settings change
  const { toast } = useToast()
  const scheduleRef = useRef<HTMLDivElement | null>(null)

  const [myAdaInitialJson, setMyAdaInitialJson] = useState<string | undefined>(undefined)

  useEffect(() => {
    loadCourses()
    loadSettings()
    refreshSchedules()

    // Check for MyADA basket in URL parameter
    if (typeof window !== "undefined") {
      const urlParams = new URLSearchParams(window.location.search)
      if (urlParams.get("myadaBasket") === "true") {
        // Open dialog - data is in clipboard, user can paste
        setIsMyADADialogOpen(true)
        // Clear the URL parameter
        window.history.replaceState({}, "", window.location.pathname)
      }
    }

    // Listen for window messages from extension (cross-origin)
    // Extension will postMessage to this window
    function handleMessage(e: MessageEvent) {
      // Accept messages from any origin (extension can send from content script)
      if (e.data && e.data.type === "SCHEddor_BASKET_UPDATE") {
        const { courseOptions } = e.data
        if (courseOptions && Array.isArray(courseOptions)) {
          const jsonText = JSON.stringify({ courseOptions }, null, 2)
          setMyAdaInitialJson(jsonText)
          setIsMyADADialogOpen(true)
        }
      }
    }
    
    window.addEventListener("message", handleMessage)
    return () => {
      window.removeEventListener("message", handleMessage)
    }
  }, [])

  const loadCourses = () => {
    try {
      const loadedCourses = getCourses()
      // TEMPORARY DEBUG: Log courses at calendar render time
      console.log("[DEBUG] Calendar render - loaded courses:", {
        count: loadedCourses.length,
        courses: loadedCourses.map((c) => ({
          id: c.id,
          title: c.course_title,
          meeting_times_count: c.meeting_times.length,
          first_meeting_days: c.meeting_times[0]?.days || [],
        })),
      })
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

  const refreshSchedules = () => {
    try {
      const list = getAllSchedules()
      setAvailableSchedules(list)
    } catch (error) {
      console.error("[Schedule] Failed to load schedules:", error)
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
      link.download = `schedule-${new Date().toISOString().split("T")[0]}.csmo`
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
    input.accept = ".csmo"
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
    try {
      const created = createSchedule()
      setScheduleTitle(created.title)
      setCourses([])
      refreshSchedules()
      toast({
        title: "New schedule created",
        description: `Switched to "${created.title}".`,
      })
    } catch (error) {
      console.error("[Schedule] Failed to create new schedule:", error)
      toast({
        title: "Error",
        description: "Failed to create new schedule",
        variant: "destructive",
      })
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
      {/* Mobile Menu Button */}
      <button
        onClick={() => setIsMobileMenuOpen(true)}
        className="fixed top-4 left-4 z-50 md:hidden p-2 rounded-md bg-card border border-border shadow-lg"
        aria-label="Open menu"
      >
        <Menu className="h-6 w-6" />
      </button>

      {/* Mobile Menu Overlay */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed md:static inset-y-0 left-0 z-40
          w-80 border-r border-border bg-card p-6 flex flex-col gap-3
          transform transition-transform duration-300 ease-in-out
          md:translate-x-0
          ${isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"}
        `}
      >
        {/* Mobile Close Button */}
        <button
          onClick={() => setIsMobileMenuOpen(false)}
          className="md:hidden absolute top-4 right-4 p-2 rounded-md hover:bg-muted"
          aria-label="Close menu"
        >
          <X className="h-5 w-5" />
        </button>
        <div className="flex items-center gap-2 mb-6">
          <div className="text-2xl font-extrabold tracking-tight" style={{ color: "#38bdf8" }}>
            Scheddor
          </div>
        </div>

        <Button 
          onClick={() => {
            setIsAddDialogOpen(true)
            setIsMobileMenuOpen(false)
          }} 
          variant="outline" 
          className="justify-start gap-3 h-12"
        >
          <PlusSquare className="h-5 w-5" />
          <span>Add Item</span>
        </Button>

        <Button
          onClick={() => {
            if (courses.length > 0) {
              handleEditCourse(courses[0])
              setIsMobileMenuOpen(false)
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

        <Button
          onClick={() => {
            refreshSchedules()
            setShowScheduleList((prev) => !prev)
          }}
          variant="outline"
          className="justify-start gap-3 h-12 bg-transparent"
        >
          <List className="h-5 w-5" />
          <span>Schedules</span>
        </Button>

        {showScheduleList && availableSchedules.length > 0 && (
          <div className="flex flex-col gap-2 ml-2">
            {availableSchedules.map((s) => (
              <Button
                key={s.id}
                variant={s.title === scheduleTitle ? "default" : "outline"}
                className="justify-start gap-2 h-10 text-sm"
                onClick={() => {
                  try {
                    setActiveSchedule(s.id)
                    setScheduleTitle(s.title)
                    const nextCourses = getCourses()
                    setCourses(nextCourses)
                    toast({
                      title: "Schedule switched",
                      description: `Now viewing "${s.title}".`,
                    })
                  } catch (error) {
                    console.error("[Schedule] Failed to switch schedule:", error)
                    toast({
                      title: "Error",
                      description: "Failed to switch schedule",
                      variant: "destructive",
                    })
                  }
                }}
              >
                {s.title}
              </Button>
            ))}
          </div>
        )}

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

        <Button 
          onClick={() => {
            setIsMyADADialogOpen(true)
            setIsMobileMenuOpen(false)
          }} 
          variant="outline" 
          className="justify-start gap-3 h-12 bg-transparent"
        >
          <Sparkles className="h-5 w-5" />
          <span>Generate Schedule</span>
        </Button>

        <Button 
          onClick={() => {
            setIsGeneratedSchedulesDialogOpen(true)
            setIsMobileMenuOpen(false)
          }} 
          variant="outline" 
          className="justify-start gap-3 h-12 bg-transparent"
        >
          <List className="h-5 w-5" />
          <span>Generated Schedules</span>
        </Button>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col w-full md:w-auto">
        {/* Header */}
        <header className="border-b border-border bg-card px-4 md:px-6 py-4 flex items-center justify-between">
          <div className="md:hidden w-10" /> {/* Spacer for mobile menu button */}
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
          <Button 
            variant="outline" 
            size="icon" 
            onClick={() => {
              setIsSettingsDialogOpen(true)
              setIsMobileMenuOpen(false)
            }}
          >
            <Settings className="h-5 w-5" />
          </Button>
        </header>

        {/* Calendar Grid */}
        <div
          id="schedule-export-area"
          ref={scheduleRef}
          className="flex-1 overflow-x-auto overflow-y-auto p-3 md:p-6"
          style={{ backgroundColor: "#020617" }}
        >
          <div className="min-w-[900px]">
            <WeeklyCalendarGrid 
            courses={courses} 
            onEditCourse={handleEditCourse} 
            onDeleteCourse={handleDeleteCourse}
            settingsKey={settingsKey}
          />
          </div>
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
      <SettingsDialog 
        open={isSettingsDialogOpen} 
        onOpenChange={setIsSettingsDialogOpen}
        onSettingsChange={() => {
          setSettingsKey((prev) => prev + 1) // Trigger grid re-render
        }}
      />
      <MyADAScheduleDialog
        open={isMyADADialogOpen}
        onOpenChange={setIsMyADADialogOpen}
        onSuccess={() => {
          loadCourses()
          refreshSchedules()
        }}
        initialCourseOptionsJson={myAdaInitialJson}
      />
      <GeneratedSchedulesDialog
        open={isGeneratedSchedulesDialogOpen}
        onOpenChange={setIsGeneratedSchedulesDialogOpen}
        onSuccess={() => {
          loadCourses()
          refreshSchedules()
        }}
      />
    </div>
  )
}
