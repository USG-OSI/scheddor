# Scheddor Importer - Chrome Extension

Chrome extension for importing course schedules from MyADA Browse Classes into Scheddor.

## Setup Instructions

### 1. Load the Extension (Unpacked)

1. Open Chrome and navigate to `chrome://extensions/`
2. Enable **Developer mode** (toggle in top-right corner)
3. Click **Load unpacked**
4. Select the `chrome-extension` folder
5. The extension should now appear in your extensions list

### 2. Configure API Base URL

1. Open `config.js` in a text editor
2. Edit the `baseUrl` property in the `SCHEddorConfig` object:
   ```javascript
   const SCHEddorConfig = {
     baseUrl: "https://your-ngrok-url.ngrok-free.dev"  // Change this
   };
   ```
3. Common URLs:
   - Local development: `http://localhost:3000`
   - Ngrok tunnel: `https://your-ngrok-url.ngrok-free.dev` (run `ngrok http 3000` to get URL)
   - Production: `https://your-domain.com`
4. Save the file
5. In Chrome extensions page (`chrome://extensions/`), click the **Reload** button (🔄) next to the extension

#### Using Ngrok for Local Development

To expose your local Scheddor instance via ngrok:

```bash
ngrok http 3000
```

Copy the `https://` URL from ngrok output and paste it into `config.js` as the `baseUrl`.

### 3. Usage

1. Navigate to MyADA Browse Classes page
2. When a course table is detected (contains "CRN" and "Meeting Times" headers), an **"Import to Scheddor"** button will appear above the table
3. Click the button to import all courses from the table
4. A toast notification will show the import status

## Security: Narrowing Permissions (After MVP)

Currently, the extension uses broad permissions for MVP testing:

```json
"host_permissions": ["*://*/*"],
"content_scripts": [{
  "matches": ["*://*/*"]
}]
```

### To Narrow Permissions for Production:

1. **Find the actual MyADA domain** (e.g., `https://myada.university.edu`)

2. **Update `manifest.json`:**

   ```json
   "host_permissions": [
     "https://myada.university.edu/*"
   ],
   "content_scripts": [{
     "matches": [
       "https://myada.university.edu/browse*",
       "https://myada.university.edu/search*"
     ],
     "js": ["config.js", "content.js"],
     "run_at": "document_idle"
   }]
   ```

3. **Update `config.js`** - Change `baseUrl` to your production API URL

4. **Test** - Ensure the extension still works on the MyADA pages

## How It Works

1. **Detection**: Content script detects tables with "CRN" and "Meeting Times" headers
2. **Injection**: Injects an "Import to Scheddor" button above the table
3. **Parsing**: When clicked, parses the table by finding column indices dynamically
4. **API Call**: Sends scraped data to `/api/import/myada` endpoint
5. **Feedback**: Shows toast notification with success/error message

## Troubleshooting

### Button doesn't appear
- Check browser console for errors (F12)
- Verify the table has headers containing "CRN" and "Meeting Times"
- Try refreshing the page
- Ensure extension is enabled and reloaded

### Import fails
- Verify Scheddor API is running and accessible
- Check `baseUrl` is correct in `config.js`
- Check browser console for network errors
- Verify CORS is enabled on the API (for localhost development)

### CORS Errors
If you see CORS errors when calling the API:
- For local development, ensure Next.js dev server allows requests from `chrome-extension://`
- Add CORS headers to API routes if needed
- For production, ensure proper CORS configuration

## Development Notes

- **No external dependencies**: Pure vanilla JavaScript
- **Manifest V3**: Uses latest Chrome extension format
- **Content script only**: No popup UI or background scripts
- **Minimal footprint**: Only activates on pages with course tables

