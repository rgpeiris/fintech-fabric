import fs from 'fs';
import path from 'path';

const CWD = process.cwd();
const apps = ['host', 'dashboard', 'catalog', 'health', 'trace', 'alerts'];

// 1. Root Cleanup
const rootFiles = ['vite.config.ts', 'index.html'];
rootFiles.forEach(f => {
  if (fs.existsSync(f)) {
    fs.unlinkSync(f);
  }
});

const rootPkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
rootPkg.scripts = {
    "dev": "node serve-mfe.mjs",
    "build": "npm run build --workspaces",
    "build:shared": "npm run build --workspace=packages/shared"
};
fs.writeFileSync('package.json', JSON.stringify(rootPkg, null, 2));

// 2. Apps @aff/shared strict versioning constraint
apps.forEach(app => {
    const p = path.join(CWD, 'apps', app, 'package.json');
    if (fs.existsSync(p)) {
        const pkg = JSON.parse(fs.readFileSync(p, 'utf8'));
        pkg.dependencies['@aff/shared'] = "^1.0.0";
        fs.writeFileSync(p, JSON.stringify(pkg, null, 2));
    }
});

// 3. Setup Shared Library build
const sharedDir = path.join(CWD, 'packages', 'shared');
fs.writeFileSync(path.join(sharedDir, 'package.json'), JSON.stringify({
    name: "@aff/shared",
    version: "1.0.0",
    main: "./dist/index.cjs",
    module: "./dist/index.js",
    types: "./dist/index.d.ts",
    exports: {
        ".": {
            "import": "./dist/index.js",
            "require": "./dist/index.cjs",
            "types": "./dist/index.d.ts"
        }
    },
    scripts: {
        "build": "vite build"
    },
    peerDependencies: {
        "react": "^19.0.0",
        "react-dom": "^19.0.0"
    },
    dependencies: {
        "lucide-react": "^0.479.0",
        "clsx": "^2.1.1",
        "tailwind-merge": "^3.5.0"
    }
}, null, 2));

fs.writeFileSync(path.join(sharedDir, 'vite.config.ts'), `
import { defineConfig } from 'vite';
import path from 'path';
export default defineConfig({
  build: {
    lib: {
      entry: path.resolve(__dirname, 'src/index.ts'),
      name: 'AffShared',
      fileName: 'index'
    },
    rollupOptions: {
      external: ['react', 'react-dom'],
      output: { globals: { react: 'React' } }
    }
  }
});
`);

console.log('Structural definitions successfully applied.');
