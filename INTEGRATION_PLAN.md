# Scheddor Integration Plan: MyADA Import + Schedule Generation

## 1. Current Stack Analysis

### Framework & Runtime
- **Next.js 16.0.10** (App Router)
- **React 19.2.0** (Client Components)
- **TypeScript 5**
- **Node.js ≥20.0.0**
- **pnpm 10.26.0**

### Backend Approach
- **Current**: Client-side only, no server API routes
- **Storage**: Browser localStorage via `lib/storage/scheduleStorage.ts`
- **Database**: Supabase schema exists in `/scripts` but **not actively used** (migrated to localStorage per `REFACTORING_SUMMARY.md`)

### Routing
- **App Router** (Next.js 13+ pattern)
- Single page: `app/page.tsx` → `SchedulePlanner` component
- No dynamic routes currently

### Data Storage
- **Active**: localStorage (`schedule_v2` key)
- **Schema**: 
  ```typescript
  Course {
    id: string
    course_title: string
    color: string
    course_type: string | null
    instructor: string | null
    location: string | null
    meeting_times: MeetingTime[]
  }
  
  MeetingTime {
    days: string[]  // ['Mon', 'Tues', 'Wed', etc.]
    start_time: string  // "HH:MM" format (24h)
    end_time: string    // "HH:MM" format (24h)
  }
  ```

---

## 2. Existing Folders & Key Modules

### Course/Schedule UI
```
components/
├── schedule-planner.tsx          # Main orchestrator component
├── weekly-calendar-grid.tsx     # Calendar visualization
├── add-course-dialog.tsx         # Course creation form
├── edit-course-dialog.tsx        # Course editing form
├── settings-dialog.tsx           # Calendar settings
└── ui/                           # shadcn/ui components
```

### Data Storage
```
lib/storage/
└── scheduleStorage.ts            # localStorage abstraction
    - getCourses()
    - addCourse()
    - updateCourse()
    - deleteCourse()
    - importCourses()
    - Multiple schedule management
```

### Utilities
```
lib/utils/
├── calendar.ts                    # Time slot generation, time formatting
└── utils.ts                      # General utilities (cn, etc.)
```

### Export/Import
```
lib/
└── exportScheduleToPng.ts        # PNG export functionality
```

### Database (Legacy/Unused)
```
scripts/
├── 001_create_tables.sql         # Original Supabase schema
├── 002_remove_auth.sql
├── 003_update_courses_table.sql  # Current schema (if DB used)
└── ...
```

### API Endpoints
**None currently exist** - app is fully client-side

---

## 3. Integration Plan: Minimal Changes

### A) MyADA Import Endpoint (Server)

**Location**: `app/api/import/myada/route.ts` (new)

**Purpose**: Accept MyADA course data, transform to Scheddor format, return courses

**Pattern**: Next.js App Router API route (server-side)

**Dependencies**: None (pure transformation logic)

---

### B) Schedule Generation Engine (Shared Module)

**Location**: `lib/schedule-generator/` (new folder)

**Purpose**: Core algorithm to generate optimal schedules from course options

**Structure**:
```
lib/schedule-generator/
├── index.ts                      # Main export: generateSchedules()
├── types.ts                      # TypeScript types
├── conflict-detector.ts          # Check time conflicts
├── optimizer.ts                  # Generate valid combinations
└── validator.ts                  # Validate generated schedules
```

**Pattern**: Pure functions, no side effects, reusable by both web app and extension

---

### C) Chrome Extension Folder

**Location**: `chrome-extension/` (new, separate folder at root)

**Structure**:
```
chrome-extension/
├── manifest.json                 # Extension manifest
├── background.js                 # Service worker (if needed)
├── content.js                    # Content script (scrape MyADA)
├── popup/
│   ├── popup.html
│   ├── popup.tsx                 # React component (if using React)
│   └── popup.css
├── options/
│   ├── options.html
│   └── options.tsx
└── shared/
    └── api-client.ts             # Call Next.js API endpoint
```

**Pattern**: Minimal, self-contained, communicates with Next.js app via API

---

## 4. Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                    Chrome Extension                         │
│  ┌──────────────┐         ┌──────────────┐                │
│  │ content.js   │────────▶│  popup.tsx   │                │
│  │ (scrape)     │         │  (UI)        │                │
│  └──────────────┘         └──────┬───────┘                │
│                                   │                         │
│                                   │ HTTP POST               │
└───────────────────────────────────┼─────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────┐
│                    Next.js App (Scheddor)                   │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  app/api/import/myada/route.ts                      │  │
│  │  - Validate MyADA format                            │  │
│  │  - Transform to Course[]                            │  │
│  └──────────────┬───────────────────────────────────────┘  │
│                 │                                           │
│                 │ uses                                      │
│                 ▼                                           │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  lib/schedule-generator/                             │  │
│  │  - generateSchedules(courses, constraints)          │  │
│  │  - detectConflicts()                                │  │
│  │  - optimize()                                        │  │
│  └──────────────┬───────────────────────────────────────┘  │
│                 │                                           │
│                 │ returns Course[]                         │
│                 ▼                                           │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  components/schedule-planner.tsx                     │  │
│  │  - Display generated schedules                       │  │
│  │  - User selects preferred                            │  │
│  └──────────────┬───────────────────────────────────────┘  │
│                 │                                           │
│                 │ saves via                                │
│                 ▼                                           │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  lib/storage/scheduleStorage.ts                      │  │
│  │  - addCourse() / importCourses()                     │  │
│  │  - localStorage persistence                          │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

---

## 5. File-by-File Change List

### New Files (Additions Only)

#### Server API Route
- ✅ `app/api/import/myada/route.ts` - MyADA import endpoint

#### Schedule Generator Module
- ✅ `lib/schedule-generator/index.ts` - Main export
- ✅ `lib/schedule-generator/types.ts` - TypeScript types
- ✅ `lib/schedule-generator/conflict-detector.ts` - Conflict detection
- ✅ `lib/schedule-generator/optimizer.ts` - Schedule optimization
- ✅ `lib/schedule-generator/validator.ts` - Validation logic

#### Chrome Extension
- ✅ `chrome-extension/manifest.json` - Extension manifest
- ✅ `chrome-extension/content.js` - Content script (MyADA scraping)
- ✅ `chrome-extension/popup/popup.html` - Extension popup UI
- ✅ `chrome-extension/popup/popup.tsx` - Popup React component (optional)
- ✅ `chrome-extension/popup/popup.css` - Popup styles
- ✅ `chrome-extension/shared/api-client.ts` - API communication
- ✅ `chrome-extension/README.md` - Extension setup instructions

### Modified Files (Minimal Edits)

#### Add Import Button to UI
- 🔧 `components/schedule-planner.tsx`
  - Add "Import from MyADA" button in sidebar
  - Add handler: `handleMyADAImport()` → calls API endpoint
  - Display generated schedule options in dialog

#### Optional: Add Import Dialog Component
- 🔧 `components/myada-import-dialog.tsx` (new, but optional)
  - Shows generated schedule options
  - User selects preferred schedule
  - Calls `importCourses()` from storage

### Unchanged Files (No Modifications)
- ✅ `lib/storage/scheduleStorage.ts` - No changes needed
- ✅ `components/weekly-calendar-grid.tsx` - No changes needed
- ✅ `components/add-course-dialog.tsx` - No changes needed
- ✅ `components/edit-course-dialog.tsx` - No changes needed
- ✅ All other existing files - No changes needed

---

## 6. Migration Strategy

### Database Status
- **Current**: No active database (localStorage only)
- **Legacy**: Supabase schema exists but unused
- **Decision**: **No database migration needed** for this feature

### Data Flow
1. **Chrome Extension** scrapes MyADA → sends to API
2. **API Endpoint** transforms data → calls schedule generator
3. **Schedule Generator** returns array of valid schedules
4. **UI** displays options → user selects → saves via existing `importCourses()`

### Backward Compatibility
- ✅ Existing localStorage data remains unchanged
- ✅ Existing import/export functionality preserved
- ✅ New feature is additive (optional button)
- ✅ No breaking changes to Course type

### Future Database Migration (If Needed)
If you later want to add database support:
1. Keep `scheduleStorage.ts` as abstraction layer
2. Add database adapter: `lib/storage/databaseStorage.ts`
3. Use environment variable to switch: `STORAGE_TYPE=local|database`
4. No changes needed to components (they use storage abstraction)

---

## 7. Implementation Order

### Phase 1: Core Engine (No UI Changes)
1. Create `lib/schedule-generator/` module
2. Implement conflict detection
3. Implement schedule optimization
4. Write unit tests (optional but recommended)

### Phase 2: API Endpoint
1. Create `app/api/import/myada/route.ts`
2. Define MyADA data format (TypeScript interface)
3. Implement transformation: MyADA → Course[]
4. Integrate schedule generator
5. Return generated schedules

### Phase 3: UI Integration
1. Add "Import from MyADA" button to `schedule-planner.tsx`
2. Create import dialog (or reuse existing import flow)
3. Display generated schedule options
4. Save selected schedule via `importCourses()`

### Phase 4: Chrome Extension
1. Create `chrome-extension/` folder structure
2. Implement content script (MyADA scraping)
3. Build popup UI
4. Connect to API endpoint
5. Test end-to-end flow

---

## 8. Key Design Decisions

### ✅ Keep Existing Patterns
- Use same TypeScript types (`Course`, `MeetingTime`)
- Use existing storage functions (`importCourses()`)
- Follow Next.js App Router conventions
- Maintain client component pattern

### ✅ Minimal Changes
- No refactoring of existing code
- Additive features only
- New modules in separate folders
- Extension is completely separate

### ✅ Reusability
- Schedule generator is pure TypeScript (no React/Next.js deps)
- Can be used by extension, web app, or future features
- API endpoint is stateless (no session management needed)

---

## 9. Dependencies to Add

### For Schedule Generator
- None (pure TypeScript)

### For API Endpoint
- None (Next.js built-in)

### For Chrome Extension
- None (vanilla JS or React if preferred)

### Optional Enhancements
- `zod` (already installed) - for MyADA data validation
- `date-fns` (already installed) - for time calculations

---

## 10. Testing Strategy

### Schedule Generator
- Unit tests for conflict detection
- Unit tests for optimization algorithm
- Edge cases: overlapping times, same course multiple sections

### API Endpoint
- Test with sample MyADA data
- Validate transformation logic
- Error handling for invalid input

### Chrome Extension
- Test scraping on actual MyADA pages
- Test API communication
- Test popup UI flow

### Integration
- End-to-end: Extension → API → Generator → UI → Storage

---

## Summary

**Total New Files**: ~10-12 files
**Total Modified Files**: 1-2 files (minimal edits)
**Breaking Changes**: None
**Database Changes**: None required
**Migration Risk**: Low (additive features only)

The plan maintains existing code structure, follows established patterns, and adds new functionality without disrupting current features.

