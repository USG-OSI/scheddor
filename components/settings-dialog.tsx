"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { useToast } from "@/hooks/use-toast"
import { X } from "lucide-react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { getAppSettings, updateAppSettings } from "@/lib/storage/scheduleStorage"
import { getTheme, setTheme, type Theme } from "@/lib/theme"

type SettingsDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSettingsChange?: () => void
}

export function SettingsDialog({ open, onOpenChange, onSettingsChange }: SettingsDialogProps) {
  const [startTime, setStartTime] = useState("11:00")
  const [endTime, setEndTime] = useState("18:00")
  const [timeInterval, setTimeInterval] = useState<"15" | "30" | "60">("30")
  const [weekStartsOn, setWeekStartsOn] = useState<"monday" | "sunday">("monday")
  const [showWeekends, setShowWeekends] = useState(true)
  const [defaultDuration, setDefaultDuration] = useState("60")
  const [theme, setThemeState] = useState<Theme>("dark")
  const { toast } = useToast()

  useEffect(() => {
    if (open) {
      const settings = getAppSettings()
      if (settings.calendarStartTime) setStartTime(settings.calendarStartTime)
      if (settings.calendarEndTime) setEndTime(settings.calendarEndTime)
      if (settings.timeInterval) setTimeInterval(settings.timeInterval as "15" | "30" | "60")
      if (settings.weekStartsOn) setWeekStartsOn(settings.weekStartsOn as "monday" | "sunday")
      if (settings.showWeekends !== undefined) setShowWeekends(settings.showWeekends)
      if (settings.defaultDuration) setDefaultDuration(settings.defaultDuration)
      setThemeState(getTheme())
    }
  }, [open])

  const handleSave = () => {
    try {
      // Validate time range
      const [startHour, startMin] = startTime.split(":").map(Number)
      const [endHour, endMin] = endTime.split(":").map(Number)
      const startMinutes = startHour * 60 + startMin
      const endMinutes = endHour * 60 + endMin

      if (startMinutes >= endMinutes) {
        toast({
          title: "Invalid time range",
          description: "End time must be after start time",
          variant: "destructive",
        })
        return
      }

      // Save app settings
      updateAppSettings({
        calendarStartTime: startTime,
        calendarEndTime: endTime,
        timeInterval,
        weekStartsOn,
        showWeekends,
        defaultDuration,
      })

      // Save theme
      setTheme(theme)

      toast({
        title: "Settings saved",
        description: "Your preferences have been updated.",
      })

      onSettingsChange?.()
      onOpenChange(false)
    } catch (error) {
      console.error("[Settings] Failed to save settings:", error)
      toast({
        title: "Error",
        description: "Failed to save settings",
        variant: "destructive",
      })
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto p-0 gap-0 bg-[var(--modal-bg)] border-[var(--modal-border)]">
        <DialogHeader className="bg-[var(--modal-surface)] text-[var(--modal-text)] p-4 rounded-t-lg flex flex-row items-center justify-between space-y-0 sticky top-0 z-10 border-b border-[var(--modal-border)]">
          <DialogTitle className="text-xl font-semibold">Settings</DialogTitle>
          <button onClick={() => onOpenChange(false)} className="text-[var(--modal-text)] hover:text-[var(--modal-muted)] transition-colors">
            <X className="h-5 w-5" />
          </button>
        </DialogHeader>

        <div className="p-6 space-y-6 bg-[var(--modal-bg)]">
          {/* Theme Selector */}
          <div className="space-y-2">
            <Label className="text-base font-semibold text-[var(--modal-text)]">Theme</Label>
            <Select value={theme} onValueChange={(value) => setThemeState(value as Theme)}>
              <SelectTrigger className="w-full bg-[var(--modal-surface)] border-[var(--modal-border)] text-[var(--modal-text)]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-[var(--modal-surface)] border-[var(--modal-border)]">
                <SelectItem value="dark" className="text-[var(--modal-text)]">Dark</SelectItem>
                <SelectItem value="light" className="text-[var(--modal-text)]">Light</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {/* Calendar Time Range */}
          <div className="space-y-3">
            <Label className="text-base font-semibold text-[var(--modal-text)]">Calendar Time Range</Label>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-sm text-[var(--modal-muted)]">Start Time</Label>
                <Input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full bg-[var(--modal-surface)] border-[var(--modal-border)] text-[var(--modal-text)]"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-sm text-[var(--modal-muted)]">End Time</Label>
                <Input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="w-full bg-[var(--modal-surface)] border-[var(--modal-border)] text-[var(--modal-text)]"
                />
              </div>
            </div>
          </div>

          {/* Time Interval */}
          <div className="space-y-2">
            <Label className="text-base font-semibold text-[var(--modal-text)]">Time Slot Interval</Label>
            <Select value={timeInterval} onValueChange={(value) => setTimeInterval(value as "15" | "30" | "60")}>
              <SelectTrigger className="w-full bg-[var(--modal-surface)] border-[var(--modal-border)] text-[var(--modal-text)]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-[var(--modal-surface)] border-[var(--modal-border)]">
                <SelectItem value="15" className="text-[var(--modal-text)]">15 minutes</SelectItem>
                <SelectItem value="30" className="text-[var(--modal-text)]">30 minutes</SelectItem>
                <SelectItem value="60" className="text-[var(--modal-text)]">60 minutes</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Week Starts On */}
          <div className="space-y-2">
            <Label className="text-base font-semibold text-[var(--modal-text)]">Week Starts On</Label>
            <Select value={weekStartsOn} onValueChange={(value) => setWeekStartsOn(value as "monday" | "sunday")}>
              <SelectTrigger className="w-full bg-[var(--modal-surface)] border-[var(--modal-border)] text-[var(--modal-text)]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-[var(--modal-surface)] border-[var(--modal-border)]">
                <SelectItem value="monday" className="text-[var(--modal-text)]">Monday</SelectItem>
                <SelectItem value="sunday" className="text-[var(--modal-text)]">Sunday</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Show Weekends */}
          <div className="flex items-center space-x-3">
            <Checkbox
              id="showWeekends"
              checked={showWeekends}
              onCheckedChange={(checked) => setShowWeekends(checked === true)}
              className="data-[state=checked]:bg-[var(--modal-accent)] data-[state=checked]:border-[var(--modal-accent)]"
            />
            <Label htmlFor="showWeekends" className="text-base font-semibold text-[var(--modal-text)] cursor-pointer">
              Show Weekends (Saturday & Sunday)
            </Label>
          </div>

          {/* Default Event Duration */}
          <div className="space-y-2">
            <Label className="text-base font-semibold text-[var(--modal-text)]">Default Event Duration (minutes)</Label>
            <Select value={defaultDuration} onValueChange={setDefaultDuration}>
              <SelectTrigger className="w-full bg-[var(--modal-surface)] border-[var(--modal-border)] text-[var(--modal-text)]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-[var(--modal-surface)] border-[var(--modal-border)]">
                <SelectItem value="15" className="text-[var(--modal-text)]">15 minutes</SelectItem>
                <SelectItem value="30" className="text-[var(--modal-text)]">30 minutes</SelectItem>
                <SelectItem value="45" className="text-[var(--modal-text)]">45 minutes</SelectItem>
                <SelectItem value="60" className="text-[var(--modal-text)]">1 hour</SelectItem>
                <SelectItem value="90" className="text-[var(--modal-text)]">1.5 hours</SelectItem>
                <SelectItem value="120" className="text-[var(--modal-text)]">2 hours</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Save Button */}
          <Button
            onClick={handleSave}
            className="w-full bg-[var(--modal-accent)] hover:bg-[var(--modal-accent-hover)] text-white py-6 text-base font-semibold"
          >
            Save Settings
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

