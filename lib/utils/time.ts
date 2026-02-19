/**
 * Time utility functions for schedule conflict detection and manipulation
 * 
 * All time formats use "HH:MM" (24-hour format, e.g., "09:00", "14:30")
 */

/**
 * Convert a time string in "HH:MM" format to minutes since midnight
 * 
 * @param timeStr - Time string in "HH:MM" format (e.g., "09:30", "14:00")
 * @returns Number of minutes since midnight (e.g., "09:30" => 570, "14:00" => 840)
 * @throws Error if time format is invalid
 * 
 * @example
 * toMinutes("09:30") // => 570
 * toMinutes("14:00") // => 840
 * toMinutes("23:59") // => 1439
 */
export function toMinutes(timeStr: string): number {
  const parts = timeStr.split(":")
  if (parts.length !== 2) {
    throw new Error(`Invalid time format: "${timeStr}". Expected "HH:MM" format.`)
  }

  const hours = Number.parseInt(parts[0], 10)
  const minutes = Number.parseInt(parts[1], 10)

  if (Number.isNaN(hours) || Number.isNaN(minutes)) {
    throw new Error(`Invalid time format: "${timeStr}". Hours and minutes must be numbers.`)
  }

  if (hours < 0 || hours > 23) {
    throw new Error(`Invalid hours: ${hours}. Must be between 0 and 23.`)
  }

  if (minutes < 0 || minutes > 59) {
    throw new Error(`Invalid minutes: ${minutes}. Must be between 0 and 59.`)
  }

  return hours * 60 + minutes
}

/**
 * Check if two time ranges overlap
 * 
 * @param aStart - Start time of first range in "HH:MM" format
 * @param aEnd - End time of first range in "HH:MM" format
 * @param bStart - Start time of second range in "HH:MM" format
 * @param bEnd - End time of second range in "HH:MM" format
 * @returns true if the ranges overlap (including touching at boundaries), false otherwise
 * 
 * @example
 * overlaps("09:00", "10:30", "10:00", "11:30") // => true (overlaps 10:00-10:30)
 * overlaps("09:00", "10:00", "10:00", "11:00") // => true (touches at boundary)
 * overlaps("09:00", "10:00", "11:00", "12:00") // => false (no overlap)
 */
export function overlaps(
  aStart: string,
  aEnd: string,
  bStart: string,
  bEnd: string
): boolean {
  const aStartMinutes = toMinutes(aStart)
  const aEndMinutes = toMinutes(aEnd)
  const bStartMinutes = toMinutes(bStart)
  const bEndMinutes = toMinutes(bEnd)

  // Check for invalid ranges (start after end)
  if (aStartMinutes >= aEndMinutes) {
    throw new Error(`Invalid time range: start (${aStart}) must be before end (${aEnd})`)
  }

  if (bStartMinutes >= bEndMinutes) {
    throw new Error(`Invalid time range: start (${bStart}) must be before end (${bEnd})`)
  }

  // Ranges overlap if: aStart < bEnd AND bStart < aEnd
  // This handles all overlap cases, including boundaries
  return aStartMinutes < bEndMinutes && bStartMinutes < aEndMinutes
}

