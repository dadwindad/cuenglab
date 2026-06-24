const { spawn, execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const ROOT = __dirname;
const BACKEND = path.join(ROOT, 'backend');
const FRONTEND = path.join(ROOT, 'frontend');

const RESET = '\x1b[0m';
const COLORS = {
  backend:  '\x1b[36m', // cyan
  frontend: '\x1b[35m', // magenta
  info:     '\x1b[33m', // yellow
  error:    '\x1b[31m', // red
};

function log(label, color, text) {
  const lines = text.toString().trimEnd().split('\n');
  for (const line of lines) {
    if (line.trim()) console.log(`${color}[${label}]${RESET} ${line}`);
  }
}

function info(msg) {
  console.log(`${COLORS.info}[DEV]${RESET} ${msg}`);
}

function ensureInstalled(dir, name) {
  const modules = path.join(dir, 'node_modules');
  if (!fs.existsSync(modules)) {
    info(`Installing dependencies for ${name}...`);
    execSync('npm install', { cwd: dir, stdio: 'inherit' });
  }
}

function startProcess(name, cwd, color) {
  const child = spawn('npm', ['run', 'dev'], {
    cwd,
    shell: true,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  child.stdout.on('data', (d) => log(name.toUpperCase(), color, d));
  child.stderr.on('data', (d) => log(name.toUpperCase(), color, d));

  child.on('exit', (code) => {
    if (code !== null && code !== 0) {
      log(name.toUpperCase(), COLORS.error, `exited with code ${code}`);
    }
  });

  return child;
}

// Install if needed
ensureInstalled(BACKEND, 'backend');
ensureInstalled(FRONTEND, 'frontend');

info('Starting backend  → http://localhost:3001');
info('Starting frontend → https://localhost:3000/cuenglab  (HTTPS — กล้องใช้งานได้บนมือถือ)');
info('Press Ctrl+C to stop both servers\n');

const backend  = startProcess('backend',  BACKEND,  COLORS.backend);
const frontend = startProcess('frontend', FRONTEND, COLORS.frontend);

function shutdown() {
  info('Shutting down...');
  backend.kill();
  frontend.kill();
  process.exit(0);
}

process.on('SIGINT',  shutdown);
process.on('SIGTERM', shutdown);
