# Integration Quick Reference

## Current Stack
- **Framework**: Next.js 16 (App Router)
- **Storage**: localStorage (no active DB)
- **API Routes**: None (client-side only)
- **Pattern**: Client components, localStorage abstraction

## What We're Adding

### 1. MyADA Import API
**File**: `app/api/import/myada/route.ts`
- Accepts MyADA course data
- Transforms to Scheddor Course format
- Returns generated schedules

### 2. Schedule Generator
**Folder**: `lib/schedule-generator/`
- Pure TypeScript module
- No React/Next.js dependencies
- Reusable by extension and web app

### 3. Chrome Extension
**Folder**: `chrome-extension/` (root level)
- Scrapes MyADA pages
- Sends data to API
- Displays results

## File Changes Summary

### New Files (12)
```
app/api/import/myada/route.ts
lib/schedule-generator/index.ts
lib/schedule-generator/types.ts
lib/schedule-generator/conflict-detector.ts
lib/schedule-generator/optimizer.ts
lib/schedule-generator/validator.ts
chrome-extension/manifest.json
chrome-extension/content.js
chrome-extension/popup/popup.html
chrome-extension/popup/popup.tsx
chrome-extension/popup/popup.css
chrome-extension/shared/api-client.ts
```

### Modified Files (1-2)
```
components/schedule-planner.tsx  # Add import button + handler
components/myada-import-dialog.tsx  # Optional new dialog
```

## Data Flow
```
Chrome Extension (scrape)
    ↓
API Endpoint (/api/import/myada)
    ↓
Schedule Generator (lib/schedule-generator)
    ↓
Return Course[] options
    ↓
UI displays options
    ↓
User selects → importCourses() → localStorage
```

## Key Constraints
- ✅ No database changes needed
- ✅ No breaking changes
- ✅ Follows existing patterns
- ✅ Additive features only

