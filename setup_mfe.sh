#!/bin/bash
set -e

# Setup Workspace
npm init -y
npm pkg set private=true
npm pkg set workspaces[]="apps/*" workspaces[]="packages/*"

# Install core dependencies at root
npm i react react-dom lucide-react react-router-dom clsx tailwind-merge framer-motion dotenv express
npm i -D typescript vite @vitejs/plugin-react tailwindcss @tailwindcss/vite autoprefixer tsx @originjs/vite-plugin-federation
npm i -D @types/react @types/react-dom @types/node

# Create shared project
mkdir -p packages/shared/src
echo '{"name": "@aff/shared","version": "1.0.0","main": "src/index.ts"}' > packages/shared/package.json
cp -r src/lib packages/shared/src/lib
cp -r src/types.ts packages/shared/src/types.ts
cp -r src/mockData.ts packages/shared/src/mockData.ts
cp src/index.css packages/shared/src/index.css

# Make apps directory
mkdir -p apps

# Create Host App
mkdir -p apps/host/src
cp package.json apps/host/package.json
npm --workspace=apps/host pkg set name="aff-host"
cp vite.config.ts apps/host/
# ... I will modify vite configs later via node script or carefully

