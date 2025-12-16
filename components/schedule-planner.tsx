"use client"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useToast } from "@/hooks/use-toast"
import { Calendar, Edit, Trash2, ImageIcon, Printer, Download, Upload, PlusSquare, Settings } from "lucide-react"
import { AddCourseDialog } from "@/components/add-course-dialog"
import { EditCourseDialog } from "@/components/edit-course-dialog"
import { WeeklyCalendarGrid } from "@/components/weekly-calendar-grid"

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
  const supabase = createClient()

  useEffect(() => {
    loadCourses()
  }, [])

  const loadCourses = async () => {
    try {
      console.log("[v0] Loading courses from database...")
      const { data, error } = await supabase.from("courses").select("*").order("created_at")

      if (error) {
        console.error("[v0] Error loading courses:", error)
        throw error
      }

      console.log("[v0] Loaded courses:", data)
      const coursesWithMeetingTimes = (data || []).map((course) => ({
        ...course,
        meeting_times: course.meeting_times || [],
      }))
      setCourses(coursesWithMeetingTimes)
    } catch (error) {
      console.error("[v0] Failed to load courses:", error)
      toast({
        title: "Error",
        description: "Failed to load courses",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleCourseAdded = () => {
    console.log("[v0] Course added, reloading courses...")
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

  const handleDeleteCourse = async (courseId: string) => {
    try {
      const { error } = await supabase.from("courses").delete().eq("id", courseId)

      if (error) throw error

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

  const handleSaveImage = () => {
    toast({
      title: "Coming Soon",
      description: "Save as image functionality will be added soon",
    })
  }

  const handlePrint = () => {
    window.print()
  }

  const handleExport = () => {
    const dataStr = JSON.stringify(courses, null, 2)
    const dataBlob = new Blob([dataStr], { type: "application/json" })
    const url = URL.createObjectURL(dataBlob)
    const link = document.createElement("a")
    link.href = url
    link.download = "schedule.json"
    link.click()
    URL.revokeObjectURL(url)
  }

  const handleImport = () => {
    const input = document.createElement("input")
    input.type = "file"
    input.accept = ".json"
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0]
      if (!file) return

      const reader = new FileReader()
      reader.onload = async (event) => {
        try {
          const importedCourses = JSON.parse(event.target?.result as string)
          for (const course of importedCourses) {
            const { id, ...courseData } = course
            await supabase.from("courses").insert(courseData)
          }
          toast({
            title: "Success",
            description: "Schedule imported successfully",
          })
          loadCourses()
        } catch (error) {
          toast({
            title: "Error",
            description: "Failed to import schedule",
            variant: "destructive",
          })
        }
      }
      reader.readAsText(file)
    }
    input.click()
  }

  const handleNewSchedule = async () => {
    if (confirm("This will delete all current courses. Continue?")) {
      try {
        await supabase.from("courses").delete().neq("id", "00000000-0000-0000-0000-000000000000")
        toast({
          title: "Success",
          description: "Schedule cleared successfully",
        })
        loadCourses()
        setScheduleTitle("Schedule Title")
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
            onChange={(e) => setScheduleTitle(e.target.value)}
            className="max-w-md text-center"
            placeholder="Schedule Title"
          />
          <Button variant="outline" size="icon">
            <Settings className="h-5 w-5" />
          </Button>
        </header>

        {/* Calendar Grid */}
        <div className="flex-1 overflow-auto p-6">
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
