const { spawn } = require('child_process');
const path = require('path');

console.log('==================================================');
console.log('Starting Story-to-Test Generator system...');
console.log('==================================================');

// Helper to log with prefix
function logWithPrefix(prefix, data) {
  const lines = data.toString().split('\n');
  lines.forEach(line => {
    if (line.trim()) {
      console.log(`[${prefix}] ${line}`);
    }
  });
}

// Start backend
console.log('Launching Express Backend (port 3001)...');
const backend = spawn('npm', ['run', 'dev'], { 
  cwd: path.join(__dirname, 'backend'),
  shell: true 
});

backend.stdout.on('data', (data) => logWithPrefix('Backend', data));
backend.stderr.on('data', (data) => logWithPrefix('Backend-Error', data));

// Start frontend
console.log('Launching React-Vite Frontend (port 5173)...');
const frontend = spawn('npm', ['run', 'dev'], { 
  cwd: path.join(__dirname, 'frontend'),
  shell: true 
});

frontend.stdout.on('data', (data) => logWithPrefix('Frontend', data));
frontend.stderr.on('data', (data) => logWithPrefix('Frontend-Error', data));

// Handle exit
process.on('SIGINT', () => {
  console.log('\nShutting down backend and frontend processes...');
  backend.kill();
  frontend.kill();
  process.exit();
});
