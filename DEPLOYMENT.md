# Netlify Deployment Guide

## Pre-Deployment Checklist

Before deploying to Netlify, ensure:

1. ✅ `pnpm-lock.yaml` is up to date with `package.json`
2. ✅ `package-lock.json` is NOT committed (it's in `.gitignore`)
3. ✅ All dependencies are installed and working locally

## Fixing Lockfile Issues

If you see `ERR_PNPM_OUTDATED_LOCKFILE` error:

### Step 1: Regenerate Lockfile Locally

```bash
# Remove old lockfile
rm pnpm-lock.yaml

# Install dependencies (this regenerates pnpm-lock.yaml)
pnpm install

# Verify it worked
pnpm run deploy:check
```

### Step 2: Commit and Push

```bash
git add pnpm-lock.yaml
git commit -m "Update pnpm lockfile"
git push
```

### Step 3: Redeploy on Netlify

Netlify will automatically detect the updated lockfile and build successfully.

## Netlify Configuration

The project is configured via `netlify.toml`:

- **Build command**: `pnpm run build`
- **Publish directory**: `.next`
- **Node version**: 20 (from `.nvmrc`)
- **Package manager**: pnpm 10.26.0 (from `package.json`)

## Environment Variables

No environment variables are required. The app uses browser localStorage for data persistence.

## Build Verification

Run locally before deploying:

```bash
pnpm run deploy:check
```

This command:
1. Installs dependencies with frozen lockfile (same as Netlify)
2. Builds the project
3. Verifies everything works

If this succeeds locally, Netlify deployment should succeed too.

## Troubleshooting

### Issue: Lockfile out of sync

**Solution**: Run `pnpm install` locally and commit `pnpm-lock.yaml`

### Issue: Wrong Node version

**Solution**: Ensure `.nvmrc` contains `20` and Netlify is using Node 20

### Issue: Build fails with missing dependencies

**Solution**: 
1. Delete `node_modules` and `pnpm-lock.yaml`
2. Run `pnpm install`
3. Commit updated `pnpm-lock.yaml`

### Issue: Netlify uses npm instead of pnpm

**Solution**: 
- Ensure `packageManager` field exists in `package.json`
- Netlify should auto-detect pnpm from this field
- Or manually set package manager in Netlify dashboard

