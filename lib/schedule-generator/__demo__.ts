/**
 * Demo script for schedule generator
 * 
 * Run with: pnpm demo:schedule
 */

import { generateSchedules, type CourseOption } from "./index"

// Sample course options for demonstration
const courseOptions: CourseOption[] = [
  {
    courseId: "cs101",
    title: "Introduction to Computer Science",
    sections: [
      {
        sectionId: "001",
        crn: "12345",
        instructor: "Dr. Smith",
        location: "Room 101",
        meeting_times: [
          {
            days: ["Mon", "Wed", "Fri"],
            start_time: "09:00",
            end_time: "10:15", // 75-minute class
          },
        ],
      },
      {
        sectionId: "002",
        crn: "12346",
        instructor: "Dr. Jones",
        location: "Room 102",
        meeting_times: [
          {
            days: ["Tue", "Thu"],
            start_time: "10:30",
            end_time: "11:45", // 75-minute class
          },
        ],
      },
    ],
  },
  {
    courseId: "math201",
    title: "Calculus II",
    sections: [
      {
        sectionId: "001",
        crn: "23456",
        instructor: "Prof. Brown",
        location: "Room 201",
        meeting_times: [
          {
            days: ["Mon", "Wed", "Fri"],
            start_time: "10:30", // Conflicts with CS101-001 (09:00-10:15 + 15min buffer = 09:00-10:30)
            end_time: "11:45",
          },
        ],
      },
      {
        sectionId: "002",
        crn: "23457",
        instructor: "Prof. Brown",
        location: "Room 201",
        meeting_times: [
          {
            days: ["Tue", "Thu"],
            start_time: "14:00",
            end_time: "15:15",
          },
        ],
      },
    ],
  },
  {
    courseId: "eng101",
    title: "English Composition",
    sections: [
      {
        sectionId: "001",
        crn: "34567",
        instructor: "Dr. Williams",
        location: "Room 301",
        meeting_times: [
          {
            days: ["Mon", "Wed"],
            start_time: "13:00", // OK with Math201-002 (14:00-15:15, no overlap even with buffer)
            end_time: "14:15",
          },
        ],
      },
      {
        sectionId: "002",
        crn: "34568",
        instructor: "Dr. Williams",
        location: "Room 301",
        meeting_times: [
          {
            days: ["Mon", "Wed", "Fri"],
            start_time: "10:30", // Conflicts with CS101-001 (09:00-10:15 + 15min = 09:00-10:30)
            end_time: "11:45",
          },
        ],
      },
    ],
  },
]

// Test case for 15-minute buffer enforcement
const bufferTestOptions: CourseOption[] = [
  {
    courseId: "test1",
    title: "Test Course 1",
    sections: [
      {
        sectionId: "001",
        crn: "11111",
        meeting_times: [
          {
            days: ["Mon"],
            start_time: "11:30",
            end_time: "12:45", // 75-minute class
          },
        ],
      },
    ],
  },
  {
    courseId: "test2",
    title: "Test Course 2",
    sections: [
      {
        sectionId: "001",
        crn: "22222",
        meeting_times: [
          {
            days: ["Mon"],
            start_time: "12:45", // Should CONFLICT (11:30-12:45 + 15min buffer = 11:30-13:00, overlaps with 12:45)
            end_time: "14:00",
          },
        ],
      },
      {
        sectionId: "002",
        crn: "22223",
        meeting_times: [
          {
            days: ["Mon"],
            start_time: "13:00", // Should be OK (11:30-12:45 + 15min = 11:30-13:00, no overlap with 13:00)
            end_time: "14:15",
          },
        ],
      },
    ],
  },
]

console.log("=== Schedule Generator Demo ===\n")
console.log(`Input: ${courseOptions.length} courses with multiple sections each\n`)

// Test 1: Basic generation (no preferences)
console.log("Test 1: Basic generation (no preferences)")
console.log("─".repeat(50))
const basicSchedules = generateSchedules(courseOptions, {}, {}, 5)
console.log(`Generated ${basicSchedules.length} valid schedules:\n`)
basicSchedules.forEach((schedule, idx) => {
  console.log(`Schedule ${idx + 1} (Score: ${schedule.score}):`)
  schedule.selectedSections.forEach((section) => {
    const course = courseOptions.find((c) =>
      c.sections.some((s) => s.sectionId === section.sectionId && s.crn === section.crn)
    )
    if (course) {
      console.log(`  - ${course.title} - Section ${section.sectionId} (${section.crn})`)
    }
  })
  console.log(`  Reasons: ${schedule.reasons.join(", ")}\n`)
})

// Test 2: With preferences (prefer free Friday, minimize gaps, no early classes)
console.log("\nTest 2: With preferences")
console.log("  - Prefer free Friday")
console.log("  - Minimize gaps")
console.log("  - No classes before 09:00")
console.log("─".repeat(50))
const preferredSchedules = generateSchedules(
  courseOptions,
  {
    preferFreeDay: "Fri",
    minimizeGaps: true,
    noMorningBefore: "09:00",
  },
  {},
  3
)
console.log(`Generated ${preferredSchedules.length} top schedules:\n`)
preferredSchedules.forEach((schedule, idx) => {
  console.log(`Schedule ${idx + 1} (Score: ${schedule.score}):`)
  schedule.selectedSections.forEach((section) => {
    const course = courseOptions.find((c) =>
      c.sections.some((s) => s.sectionId === section.sectionId && s.crn === section.crn)
    )
    if (course) {
      console.log(`  - ${course.title} - Section ${section.sectionId}`)
      section.meeting_times.forEach((mt) => {
        console.log(`    ${mt.days.join(", ")}: ${mt.start_time}-${mt.end_time}`)
      })
    }
  })
  console.log(`  Reasons: ${schedule.reasons.join(", ")}\n`)
})

// Test 3: 15-minute buffer enforcement
console.log("\nTest 3: 15-minute buffer enforcement")
console.log("  Course 1: Mon 11:30-12:45")
console.log("  Course 2 Section 001: Mon 12:45-14:00 (should CONFLICT)")
console.log("  Course 2 Section 002: Mon 13:00-14:15 (should be OK)")
console.log("─".repeat(50))
const bufferSchedules = generateSchedules(bufferTestOptions, {}, {}, 10)
console.log(`Generated ${bufferSchedules.length} valid schedules:\n`)
if (bufferSchedules.length === 1) {
  const schedule = bufferSchedules[0]
  console.log(`Schedule (Score: ${schedule.score}):`)
  schedule.selectedSections.forEach((section) => {
    const course = bufferTestOptions.find((c) =>
      c.sections.some((s) => s.sectionId === section.sectionId && s.crn === section.crn)
    )
    if (course) {
      section.meeting_times.forEach((mt) => {
        console.log(`  ${course.title} ${section.sectionId}: ${mt.days.join(", ")} ${mt.start_time}-${mt.end_time}`)
      })
    }
  })
  console.log(`  Reasons: ${schedule.reasons.join(", ")}\n`)
  console.log("✅ Expected: Only Course 1 + Course 2 Section 002 (13:00 start) should be valid\n")
} else {
  console.log(`⚠️  Expected 1 schedule, got ${bufferSchedules.length}\n`)
}

// Test 4: With locked section
console.log("\nTest 4: With locked section (CS101 Section 001)")
console.log("─".repeat(50))
const lockedSchedules = generateSchedules(
  courseOptions,
  {
    minimizeGaps: true,
  },
  {
    cs101: "001", // Lock CS101 to section 001
  },
  3
)
console.log(`Generated ${lockedSchedules.length} schedules with locked section:\n`)
lockedSchedules.forEach((schedule, idx) => {
  console.log(`Schedule ${idx + 1} (Score: ${schedule.score}):`)
  const cs101Section = schedule.selectedSections.find((s) =>
    courseOptions[0].sections.some((sec) => sec.sectionId === s.sectionId && sec.crn === s.crn)
  )
  console.log(`  CS101: Section ${cs101Section?.sectionId} (LOCKED)`)
  schedule.selectedSections
    .filter((s) => s.sectionId !== cs101Section?.sectionId || s.crn !== cs101Section?.crn)
    .forEach((section) => {
      const course = courseOptions.find((c) =>
        c.sections.some((sec) => sec.sectionId === section.sectionId && sec.crn === section.crn)
      )
      if (course) {
        console.log(`  ${course.title}: Section ${section.sectionId}`)
      }
    })
  console.log(`  Reasons: ${schedule.reasons.join(", ")}\n`)
})

console.log("Demo complete! ✅")
