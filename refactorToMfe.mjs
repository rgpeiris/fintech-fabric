import fs from 'fs';
import path from 'path';

const CWD = process.cwd();

const apps = ['host', 'dashboard', 'catalog', 'health', 'trace', 'alerts'];

// 1. Update root package.json for workspaces
const rootPkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
rootPkg.private = true;
rootPkg.workspaces = ["apps/*", "packages/*"];
rootPkg.scripts = {
    ...rootPkg.scripts,
    "dev:host": "npm run dev --workspace=apps/host",
    "dev:all": "npm run dev --workspaces"
};
// Add originjs plugin
rootPkg.devDependencies = {
    ...rootPkg.devDependencies,
    "@originjs/vite-plugin-federation": "^1.3.8"
};
fs.writeFileSync('package.json', JSON.stringify(rootPkg, null, 2));

// 2. Create workspace structure
fs.mkdirSync('packages/shared/src/lib', { recursive: true });
fs.mkdirSync('apps', { recursive: true });

// Move shared files
const sharedFiles = [
    { src: 'src/mockData.ts', dest: 'packages/shared/src/mockData.ts' },
    { src: 'src/types.ts', dest: 'packages/shared/src/types.ts' },
    { src: 'src/lib/utils.ts', dest: 'packages/shared/src/lib/utils.ts' }
];

sharedFiles.forEach(file => {
    if (fs.existsSync(file.src)) {
        fs.copyFileSync(file.src, file.dest);
    }
});

// Shared package.json
fs.writeFileSync('packages/shared/package.json', JSON.stringify({
    name: "@aff/shared",
    version: "1.0.0",
    main: "src/index.ts"
}, null, 2));

fs.writeFileSync('packages/shared/src/index.ts', `
export * from './mockData';
export * from './types';
export * from './lib/utils';
`);

// 3. Create Apps
apps.forEach((app, idx) => {
    const appDir = path.join(CWD, 'apps', app);
    fs.mkdirSync(path.join(appDir, 'src'), { recursive: true });
    
    const port = 3000 + idx;

    // package.json for each MFE
    fs.writeFileSync(path.join(appDir, 'package.json'), JSON.stringify({
        name: `@aff/${app}`,
        private: true,
        version: "1.0.0",
        type: "module",
        scripts: {
            "dev": `vite --port ${port} --strictPort`,
            "build": "vite build",
            "preview": `vite preview --port ${port} --strictPort`
        },
        dependencies: {
            "react": "^19.0.0",
            "react-dom": "^19.0.0",
            "lucide-react": "^0.546.0",
            "clsx": "^2.1.1",
            "tailwind-merge": "^3.5.0",
            "@aff/shared": "*"
        }
    }, null, 2));

    // Vite Config
    let federationConfig = '';
    if (app === 'host') {
        federationConfig = `federation({
            name: 'host-app',
            remotes: {
                dashboard: 'http://localhost:3001/assets/remoteEntry.js',
                catalog: 'http://localhost:3002/assets/remoteEntry.js',
                health: 'http://localhost:3003/assets/remoteEntry.js',
                trace: 'http://localhost:3004/assets/remoteEntry.js',
                alerts: 'http://localhost:3005/assets/remoteEntry.js'
            },
            shared: ['react', 'react-dom']
        })`;
    } else {
        federationConfig = `federation({
            name: '${app}',
            filename: 'remoteEntry.js',
            exposes: {
                './App': './src/App.tsx'
            },
            shared: ['react', 'react-dom']
        })`;
    }
    
    fs.writeFileSync(path.join(appDir, 'vite.config.ts'), `
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import federation from '@originjs/vite-plugin-federation'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    ${federationConfig}
  ],
  build: {
    target: 'esnext',
    minify: false,
    cssCodeSplit: false
  }
})
`);

    // Standard HTML and main.tsx
    fs.writeFileSync(path.join(appDir, 'index.html'), `
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>AFF MFE - ${app}</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
`);

    fs.writeFileSync(path.join(appDir, 'src', 'main.tsx'), `
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
`);

    // Copy over standard index.css
    if (fs.existsSync('src/index.css')) {
        fs.copyFileSync('src/index.css', path.join(appDir, 'src', 'index.css'));
    }
});

console.log("MFE architecture scaffolding generated successfully.");
