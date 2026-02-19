# Scheddor - College Schedule Planner

A modern, feature-rich schedule planner for managing courses and events with a beautiful weekly calendar view.

## Features

- 📅 Weekly calendar grid view
- ➕ Add/Edit/Delete courses and events
- 🎨 Customizable colors and themes
- 📤 Export schedule as PNG image
- 💾 Multiple schedule management
- ⚙️ Customizable settings (time range, intervals, week start)
- 📱 Responsive design

## Tech Stack

- **Framework**: Next.js 16.0.10
- **UI**: React 19, Tailwind CSS, Radix UI
- **Package Manager**: pnpm 10.26.0
- **Language**: TypeScript

## Prerequisites

- Node.js 20+ (LTS recommended)
- pnpm 10.0.0+

## Local Development

1. **Install dependencies:**
   ```bash
   pnpm install
   ```

2. **Run development server:**
   ```bash
   pnpm dev
   ```

3. **Build for production:**
   ```bash
   pnpm build
   ```

4. **Start production server:**
   ```bash
   pnpm start
   ```

5. **Verify deployment readiness:**
   ```bash
   pnpm run deploy:check
   ```

## Deploy to Netlify

### Quick Deploy

1. Connect your GitHub repository to Netlify
2. Netlify will auto-detect settings from `netlify.toml`
3. Deploy!

### Manual Configuration

If you need to configure manually in Netlify dashboard:

**Build Settings:**
- **Build command**: `pnpm run build`
- **Publish directory**: `.next`
- **Node version**: `20` (or use `.nvmrc`)

**Environment Variables:**
- No environment variables required for basic functionality
- All data is stored in browser localStorage

**Package Manager:**
- Netlify will auto-detect pnpm from `packageManager` field in `package.json`

### Netlify Configuration Details

The project includes `netlify.toml` with:
- Next.js plugin (`@netlify/plugin-nextjs`)
- Node.js 20
- pnpm 10.26.0
- Build command: `pnpm run build`
- Publish directory: `.next`

### Troubleshooting

**Lockfile Issues:**
If you see `ERR_PNPM_OUTDATED_LOCKFILE`:
1. Ensure `pnpm-lock.yaml` is committed to git
2. Run `pnpm install` locally to regenerate lockfile
3. Commit the updated `pnpm-lock.yaml`
4. Push and redeploy

**Build Failures:**
- Ensure Node.js 20+ is used (check `.nvmrc`)
- Verify `pnpm-lock.yaml` matches `package.json`
- Run `pnpm run deploy:check` locally before deploying

**Missing Dependencies:**
If dependencies are missing in lockfile:
```bash
# Remove lockfile and regenerate
rm pnpm-lock.yaml
pnpm install
git add pnpm-lock.yaml
git commit -m "Update pnpm lockfile"
```

## Project Structure

```
├── app/                 # Next.js app directory
├── components/          # React components
│   ├── ui/             # UI primitives (shadcn/ui)
│   └── ...
├── lib/                 # Utilities and storage
│   ├── storage/        # localStorage management
│   └── ...
├── hooks/              # React hooks
├── public/             # Static assets
└── styles/             # Global styles
```

## Package Manager

This project uses **pnpm** as the package manager. The `package-lock.json` file is ignored in favor of `pnpm-lock.yaml`.

**Important:** Always use `pnpm` commands, not `npm`:
- ✅ `pnpm install`
- ✅ `pnpm add <package>`
- ❌ `npm install` (will create conflicting lockfile)

## License

Private project
