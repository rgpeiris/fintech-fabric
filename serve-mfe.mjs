import { spawn, execSync } from 'child_process';
import http from 'http';

const apiServices = [
  { name: 'api', port: 3010, checkPath: '/health/ready', isApi: true }
];

const remotes = [
  { name: 'dashboard', port: 3001 },
  { name: 'catalog', port: 3002 },
  { name: 'health', port: 3003 },
  { name: 'trace', port: 3004 },
  { name: 'alerts', port: 3005 }
];

const procs = new Map();

const log = (msg, level = 'INFO') => {
  const ts = new Date().toISOString();
  console.log(`[${ts}] [${level}] ${msg}`);
};

const checkHealth = (port, path = '/assets/remoteEntry.js') => {
  return new Promise((resolve) => {
    const req = http.get(`http://localhost:${port}${path}`, (res) => {
      resolve(res.statusCode === 200 || res.statusCode === 304);
    });
    req.on('error', () => resolve(false));
    req.setTimeout(2000, () => {
        req.destroy();
        resolve(false);
    });
  });
};

const pollReadiness = async (port, path = '/assets/remoteEntry.js', retries = 20) => {
  for (let i = 0; i < retries; i++) {
    const ready = await checkHealth(port, path);
    if (ready) return true;
    await new Promise(r => setTimeout(r, 1000));
  }
  return false;
};

function bootRemote(r, attempt = 0) {
  const isHost = r.isHost || false;
  const isApi = r.isApi || false;
  const command = isHost || isApi ? 'dev' : 'preview';
  const kind = isHost ? 'Host' : isApi ? 'API' : 'Remote';
  log(`Starting ${kind} MFE: ${r.name} (Port: ${r.port}, Attempt: ${attempt + 1})`);
  
  const p = spawn('npm', ['run', command, `--workspace=apps/${r.name}`], { stdio: 'pipe' });
  
  p.stdout.on('data', d => process.stdout.write(`[${r.name}] ${d}`));
  p.stderr.on('data', d => process.stderr.write(`[${r.name}] ERR: ${d}`));
  
  p.on('exit', code => {
    procs.delete(r.name);
    if (code !== 0 && code !== null) {
      const delay = Math.min(2 ** attempt * 1000, 30000);
      log(`${kind} ${r.name} died (Code: ${code}). Restarting in ${delay}ms...`, 'ERROR');
      setTimeout(() => bootRemote(r, attempt + 1), delay);
    } else if (isHost) {
        log('Host shut down gracefully. Closing cluster.');
        shutdown();
    }
  });

  procs.set(r.name, p);
  return p;
}

async function boot() {
  log('AFF MFE PLATFORM: SUPERVISOR INITIALIZING');
  
  log('Phase 1/3: Shared Contract Build');
  try {
    execSync('npm run build --workspace=packages/shared', { stdio: 'inherit' });
    log('Library build complete.');
  } catch (_err) {
    log('Shared library build failed. Aborting.', 'FATAL');
    process.exit(1);
  }

  log('Phase 2/3: Remote Artifact Generation (dev mode)');
  const remoteBuildOrder = ['dashboard', 'catalog', 'health', 'trace', 'alerts'];
  for (const name of remoteBuildOrder) {
    try {
      execSync(`npm run build --workspace=apps/${name}`, { stdio: 'inherit' });
    } catch (_err) {
      log(`Remote build failed for ${name}. Aborting.`, 'FATAL');
      process.exit(1);
    }
  }
  // Build host in development mode (skips production SRI/HTTPS policy gate)
  try {
    execSync('npm run build:dev --workspace=apps/host', { stdio: 'inherit' });
    log('All workspace builds complete.');
  } catch (_err) {
    log('Host build failed. Aborting.', 'FATAL');
    process.exit(1);
  }

  log('Phase 3/3: Cluster Bootstrapping');

  apiServices.forEach(svc => bootRemote(svc));
  log('Waiting for API readiness...');
  try {
    await Promise.all(apiServices.map(svc => pollReadiness(svc.port, svc.checkPath).then(ok => {
      if (!ok) throw new Error(`${svc.name} readiness timeout`);
      log(`Status: ${svc.name} UP`);
    })));
  } catch (err) {
    log(`API Readiness Validation Failed: ${err.message}`, 'FATAL');
    shutdown();
  }
  
  remotes.forEach(r => bootRemote(r));

  log('Waiting for network readiness of all remotes...');
  try {
    await Promise.all(remotes.map(r => pollReadiness(r.port).then(ok => {
      if(!ok) throw new Error(`${r.name} readiness timeout`);
      log(`Status: ${r.name} UP`);
    })));
  } catch (err) {
    log(`Readiness Validation Failed: ${err.message}`, 'FATAL');
    shutdown();
  }

  log('All remotes verified. Booting Host Orchestrator...');
  bootRemote({ name: 'host', port: 3000, isHost: true });

  log('Waiting for host orchestrator readiness...');
  // Check port 3000 (just need to know if it's accepting connections)
  let hostReady = false;
  for(let i=0; i<30; i++) {
     try {
         await new Promise((resolve, reject) => {
             const req = http.request({ port: 3000, method: 'HEAD' }, (_res) => resolve(true));
             req.on('error', reject);
             req.end();
         });
         hostReady = true;
         break;
     } catch(_e) {
         await new Promise(r => setTimeout(r, 1000));
     }
  }

  if (!hostReady) {
      log('Host failed readiness probe.', 'FATAL');
      shutdown();
  }
  log('AFF MFE Platform is fully operational.');
}

function shutdown() {
  log('PLATFORM TEARDOWN INITIATED');
  for (const [name, p] of procs) {
    log(`Terminating ${name}...`);
    p.kill('SIGTERM');
  }
  process.exit();
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

boot().catch(err => {
    log(err.stack, 'FATAL');
    process.exit(1);
});
