# Favicon Setup Instructions

## Current Status

I've created SVG favicons (`favicon.svg` and `apple-touch-icon.svg`), but browsers require actual image files for best compatibility.

## Required Files

You need to create these image files:

1. **`public/favicon.ico`** - 32x32 or 16x16 ICO file
2. **`public/apple-touch-icon.png`** - 180x180 PNG file

## Quick Solution

### Option 1: Use Online Converter
1. Use the SVG files I created (`public/favicon.svg` and `public/apple-touch-icon.svg`)
2. Convert them using an online tool:
   - SVG to ICO: https://convertio.co/svg-ico/
   - SVG to PNG: https://convertio.co/svg-png/
3. Save as:
   - `favicon.ico` (32x32) → `public/favicon.ico`
   - `apple-touch-icon.png` (180x180) → `public/apple-touch-icon.png`

### Option 2: Use Design Tool
1. Create a simple icon with "S" letter in cyan (#38bdf8) color
2. Export as:
   - ICO format (32x32) → `public/favicon.ico`
   - PNG format (180x180) → `public/apple-touch-icon.png`

### Option 3: Use Existing Logo
If you have a Scheddor logo:
1. Resize to 32x32 → `public/favicon.ico`
2. Resize to 180x180 → `public/apple-touch-icon.png`

## Optional: Additional Icons

For PWA support, you can also create:
- `public/icon-192.png` (192x192)
- `public/icon-512.png` (512x512)

These are referenced in `site.webmanifest` but optional.

## After Creating Files

Once you've added the image files, the favicon will automatically work. The metadata in `app/layout.tsx` is already configured to use them.

