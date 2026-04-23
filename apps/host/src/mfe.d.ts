/// <reference types="vite/client" />

// Module Federation remote type stubs.
// These modules are resolved at runtime by @originjs/vite-plugin-federation
// from the URLs declared in public/remotes.json — they have no local source.
declare module 'dashboard/App' {
  const App: React.ComponentType;
  export default App;
}

declare module 'catalog/App' {
  const App: React.ComponentType;
  export default App;
}

declare module 'health/App' {
  const App: React.ComponentType;
  export default App;
}

declare module 'trace/App' {
  const App: React.ComponentType;
  export default App;
}

declare module 'alerts/App' {
  const App: React.ComponentType;
  export default App;
}

// Build-time constants injected by vite.config.ts `define` from remotes.json.
declare const __AFF_ALLOWED_ORIGINS__: string[];
declare const __AFF_REMOTE_ORIGINS__: Record<string, string>;
