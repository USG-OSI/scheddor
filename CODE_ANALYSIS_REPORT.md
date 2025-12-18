# Code Analysis Report - Schedor Repository

## Critical Errors Found

### 1. **SCHEMA MISMATCH: Database Insertion vs. Type Definition** (CRITICAL)

**Location**: `components/add-course-dialog.tsx` (lines 187-197)

**Problem**: 
The `add-course-dialog.tsx` inserts data using the OLD schema structure:
- Inserts `course_name` and `course_code` (old schema fields)
- Inserts `day_of_week`, `start_time`, `end_time` (old schema - single meeting time)
- Creates multiple database records (one per day per meeting time)

However, the Course type in `schedule-planner.tsx` expects:
- `course_title` (new schema field)
- `meeting_times` array (new schema - multiple meeting times as JSONB)

**Current Code (WRONG)**:
```typescript
coursesToInsert.push({
  course_name: courseTitle,        // ❌ Should be course_title
  course_code: courseTitle,        // ❌ This field doesn't exist in new schema
  color: color,
  instructor: instructor || null,
  location: location || null,
  notes: courseType || null,       // ❌ Should be course_type
  day_of_week: day,                // ❌ Should be in meeting_times JSONB
  start_time: `...`,               // ❌ Should be in meeting_times JSONB
  end_time: `...`,                 // ❌ Should be in meeting_times JSONB
})
```

**Expected Structure** (based on SQL script 003_update_courses_table.sql):
```typescript
{
  course_title: courseTitle,
  color: color,
  course_type: courseType || null,
  instructor: instructor || null,
  location: location || null,
  meeting_times: [
    {
      days: ['Mon', 'Wed'],
      start_time: '09:00:00',
      end_time: '10:30:00'
    }
  ]
}
```

---

### 2. **TYPE ERRORS: edit-course-dialog.tsx** (CRITICAL)

**Location**: `components/edit-course-dialog.tsx` (multiple lines)

**Problems**:

#### 2a. Accessing Non-Existent Properties (lines 35-44, 52-61)
The code tries to access properties that don't exist in the Course type:

```typescript
// ❌ These properties don't exist in Course type
course_code: course.course_code,      // Course type has course_title, not course_code
course_name: course.course_name,      // Course type has course_title, not course_name
day_of_week: course.day_of_week,      // Days are in meeting_times[].days
start_time: course.start_time,        // Times are in meeting_times[].start_time
end_time: course.end_time,            // Times are in meeting_times[].end_time
credits: course.credits.toString(),   // credits doesn't exist in Course type
```

#### 2b. Form Data Structure Mismatch (lines 34-44)
The formData state structure doesn't match the Course type:

```typescript
// ❌ Wrong structure
const [formData, setFormData] = useState({
  course_code: course.course_code,      // Should be course_title
  course_name: course.course_name,      // Should be course_title
  // ... other wrong fields
})
```

**Expected**: Should match Course type structure with meeting_times array.

#### 2c. Update Operation Mismatch (lines 70-76)
The update operation uses wrong field names:

```typescript
// ❌ Wrong fields being updated
.update({
  ...formData,
  credits: Number.parseInt(formData.credits),  // credits doesn't exist
  // Uses course_code, course_name, day_of_week, etc. which don't exist
})
```

---

### 3. **LOGIC ERROR: Multiple Records vs. Single Record with Array** (CRITICAL)

**Location**: `components/add-course-dialog.tsx` (lines 183-199)

**Problem**: 
The code creates multiple database records (one per day per meeting time), but the new schema expects a SINGLE course record with a `meeting_times` JSONB array.

**Current Logic (WRONG)**:
```typescript
for (const mt of meetingTimes) {
  if (mt.days.length === 0) continue
  for (const day of mt.days) {  // ❌ Creates separate record for each day
    coursesToInsert.push({...})  // Wrong approach
  }
}
```

**Expected Logic**: 
Should create ONE course record with ALL meeting times in a JSONB array.

---

### 4. **MISSING FIELD MAPPING: course_type vs notes** (MEDIUM)

**Location**: `components/add-course-dialog.tsx` (line 193)

**Problem**: 
The code stores `courseType` in the `notes` field:
```typescript
notes: courseType || null, // ❌ Should be course_type field
```

But the schema has a dedicated `course_type` field, and the Course type expects `course_type`, not `notes`.

---

### 5. **INCONSISTENT DAY FORMAT** (MEDIUM)

**Location**: Multiple files

**Problem**:
- `add-course-dialog.tsx` uses: `["Mon", "Tues", "Wed", "Thurs", "Fri", "Sat", "Sun"]`
- `edit-course-dialog.tsx` expects: `["Monday", "Tuesday", "Wednesday", ...]`
- `weekly-calendar-grid.tsx` has mapping `DAY_SHORT_MAP` to convert

This inconsistency can cause bugs when matching days.

---

### 6. **MISSING ERROR HANDLING** (LOW)

**Location**: `components/schedule-planner.tsx` (line 165)

**Problem**: 
Uses `confirm()` which is a browser API, but no error handling if the user interaction fails.

---

## Summary of Required Fixes

### Priority 1 (Critical - Breaks Functionality):
1. ✅ Fix `add-course-dialog.tsx` to insert data matching the Course type schema
   - Use `course_title` instead of `course_name`/`course_code`
   - Store meeting times as JSONB array, not separate records
   - Use `course_type` instead of `notes`

2. ✅ Fix `edit-course-dialog.tsx` to match Course type structure
   - Remove references to `course_code`, `course_name`, `day_of_week`, `start_time`, `end_time`, `credits`
   - Update to work with `course_title` and `meeting_times` array

### Priority 2 (Medium - Data Inconsistency):
3. ✅ Standardize day format across all components
4. ✅ Fix `course_type` field mapping

### Priority 3 (Low - Code Quality):
5. ✅ Improve error handling in `handleNewSchedule`

---

## Type Definitions Reference

**Current Course Type** (from schedule-planner.tsx):
```typescript
export type Course = {
  id: string
  course_title: string          // ✅ Used correctly in weekly-calendar-grid
  color: string
  course_type: string | null    // ✅ Exists in schema
  instructor: string | null
  location: string | null
  meeting_times: MeetingTime[]  // ✅ Array structure
}

export type MeetingTime = {
  days: string[]                // Array like ["Mon", "Wed"]
  start_time: string            // Format: "HH:mm:ss" (24-hour)
  end_time: string              // Format: "HH:mm:ss" (24-hour)
}
```
