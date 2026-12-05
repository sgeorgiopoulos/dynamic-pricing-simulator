const { spawn } = require('node:child_process');
const electronPath = require('electron');
const env = { ...process.env };

delete env.ELECTRON_RUN_AS_NODE;

const child = spawn(electronPath, ['electron/main.cjs'], {
  env,
  stdio: 'inherit',
});

child.on('error', (error) => {
  console.error('Unable to launch the desktop app:', error);
  process.exitCode = 1;
});

child.on('exit', (code) => {
  process.exitCode = code ?? 1;
});
