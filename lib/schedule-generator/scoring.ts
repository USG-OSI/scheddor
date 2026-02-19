import type { Section, ScheduleResult, Preferences } from "./types"
import { toMinutes } from "@/lib/utils/time"

/**
 * Calculate the score for a schedule based on preferences
 */
export function calculateScore(
  sections: Section[],
  preferences: Preferences = {}
): { score: number; reasons: string[] } {
  let score = 0
  const reasons: string[] = []

  // Group meetings by day for gap and free day calculations
  const meetingsByDay: Record<string, Array<{ start: string; end: string }>> = {
    Mon: [],
    Tue: [],
    Wed: [],
    Thu: [],
    Fri: [],
    Sat: [],
    Sun: [],
  }

  // Collect all meetings from all sections
  for (const section of sections) {
    for (const meetingTime of section.meeting_times) {
      // Normalize day names (handle variants)
      const normalizedDays = meetingTime.days.map((day) => {
        const dayMap: Record<string, string> = {
          Mon: "Mon",
          Monday: "Mon",
          Tue: "Tue",
          Tues: "Tue",
          Tuesday: "Tue",
          Wed: "Wed",
          Wednesday: "Wed",
          Thu: "Thu",
          Thurs: "Thu",
          Thursday: "Thu",
          Fri: "Fri",
          Friday: "Fri",
          Sat: "Sat",
          Saturday: "Sat",
          Sun: "Sun",
          Sunday: "Sun",
        }
        return dayMap[day] || day
      })

      for (const day of normalizedDays) {
        if (meetingsByDay[day]) {
          meetingsByDay[day].push({
            start: meetingTime.start_time,
            end: meetingTime.end_time,
          })
        }
      }
    }
  }

  // 1. Minimize gaps calculation
  if (preferences.minimizeGaps) {
    let totalGapMinutes = 0
    for (const day of Object.keys(meetingsByDay)) {
      const meetings = meetingsByDay[day]
      if (meetings.length > 1) {
        // Sort by start time
        const sorted = [...meetings].sort((a, b) => {
          const aStart = toMinutes(a.start)
          const bStart = toMinutes(b.start)
          return aStart - bStart
        })

        // Calculate gaps between consecutive meetings
        for (let i = 0; i < sorted.length - 1; i++) {
          const currentEnd = toMinutes(sorted[i].end)
          const nextStart = toMinutes(sorted[i + 1].start)
          if (nextStart > currentEnd) {
            const gapMinutes = nextStart - currentEnd
            // Snap gap to 15-minute grid (round to nearest multiple of 15, minimum 15)
            const snappedGap = Math.max(15, Math.round(gapMinutes / 15) * 15)
            totalGapMinutes += snappedGap
          }
        }
      }
    }

    score -= totalGapMinutes
    if (totalGapMinutes > 0) {
      reasons.push(`Low gaps: ${totalGapMinutes}m`)
    } else {
      reasons.push("No gaps")
    }
  }

  // 2. No morning before threshold
  if (preferences.noMorningBefore) {
    const thresholdMinutes = toMinutes(preferences.noMorningBefore)
    let earlyMeetingCount = 0
    let totalPenalty = 0

    for (const section of sections) {
      for (const meetingTime of section.meeting_times) {
        const startMinutes = toMinutes(meetingTime.start_time)
        if (startMinutes < thresholdMinutes) {
          earlyMeetingCount++
          const penalty = 1000 + (thresholdMinutes - startMinutes)
          totalPenalty += penalty
        }
      }
    }

    score -= totalPenalty
    if (earlyMeetingCount > 0) {
      reasons.push(`${earlyMeetingCount} early class${earlyMeetingCount > 1 ? "es" : ""}`)
    } else {
      reasons.push("No early classes")
    }
  }

  // 3. Prefer free day
  if (preferences.preferFreeDay) {
    const freeDay = preferences.preferFreeDay
    const meetingsOnFreeDay = meetingsByDay[freeDay] || []
    if (meetingsOnFreeDay.length === 0) {
      score += 5000
      reasons.push(`Free ${freeDay}`)
    } else {
      reasons.push(`${meetingsOnFreeDay.length} meeting${meetingsOnFreeDay.length > 1 ? "s" : ""} on ${freeDay}`)
    }
  }

  // 4. Prefer morning (first class starts before 12:00)
  if (preferences.preferMorning) {
    let earliestStart: number | null = null
    for (const section of sections) {
      for (const meetingTime of section.meeting_times) {
        const startMinutes = toMinutes(meetingTime.start_time)
        if (earliestStart === null || startMinutes < earliestStart) {
          earliestStart = startMinutes
        }
      }
    }
    if (earliestStart !== null) {
      const noonMinutes = toMinutes("12:00")
      if (earliestStart < noonMinutes) {
        const bonus = 3000 - (earliestStart / 60) * 10 // Bonus decreases as start time gets later
        score += bonus
        const hours = Math.floor(earliestStart / 60)
        const minutes = earliestStart % 60
        reasons.push(`Morning start: ${hours}:${minutes.toString().padStart(2, "0")}`)
      } else {
        reasons.push(`Late start: after 12:00`)
      }
    }
  }

  // 5. Prefer midday (first class starts after 11:00 and before 15:00)
  if (preferences.preferMidday) {
    let earliestStart: number | null = null
    for (const section of sections) {
      for (const meetingTime of section.meeting_times) {
        const startMinutes = toMinutes(meetingTime.start_time)
        if (earliestStart === null || startMinutes < earliestStart) {
          earliestStart = startMinutes
        }
      }
    }
    if (earliestStart !== null) {
      const elevenAM = toMinutes("11:00")
      const threePM = toMinutes("15:00")
      if (earliestStart >= elevenAM && earliestStart < threePM) {
        score += 3000
        const hours = Math.floor(earliestStart / 60)
        const minutes = earliestStart % 60
        reasons.push(`Midday start: ${hours}:${minutes.toString().padStart(2, "0")}`)
      } else if (earliestStart < elevenAM) {
        // Penalize very early starts
        const penalty = (elevenAM - earliestStart) * 2
        score -= penalty
        const hours = Math.floor(earliestStart / 60)
        const minutes = earliestStart % 60
        reasons.push(`Early start: ${hours}:${minutes.toString().padStart(2, "0")} (penalty)`)
      } else {
        reasons.push(`Late start: after 15:00`)
      }
    }
  }

  // If no preferences specified, give base score
  if (reasons.length === 0) {
    reasons.push("Valid schedule")
  }

  return { score, reasons }
}

/**
 * Create a ScheduleResult from selected sections
 */
export function createScheduleResult(
  sections: Section[],
  preferences: Preferences = {}
): ScheduleResult {
  const { score, reasons } = calculateScore(sections, preferences)
  return {
    selectedSections: sections,
    score,
    reasons,
  }
}

