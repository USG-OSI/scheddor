#!/bin/bash
# Script to regenerate pnpm-lock.yaml
# Run this if lockfile is out of sync with package.json

echo "Removing old lockfile..."
rm -f pnpm-lock.yaml

echo "Installing dependencies with pnpm..."
pnpm install

echo "Lockfile regenerated successfully!"
echo "Please commit pnpm-lock.yaml to git"

