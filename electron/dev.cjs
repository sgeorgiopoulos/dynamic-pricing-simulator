const { spawn } = require('node:child_process');
const path = require('node:path');

const projectRoot = path.resolve(__dirname, '..');
const electronPath = require('electron');
const env = { ...process.env };

delete env.ELECTRON_RUN_AS_NODE;

let electronProcess;
let viteServer;
let isClosing = false;

async function close(code = 0) {
  if (isClosing) return;
  isClosing = true;
  process.exitCode = code;

  if (electronProcess && !electronProcess.killed) {
    electronProcess.kill();
  }

  if (viteServer) {
    await viteServer.close();
  }
}

async function start() {
  const { createServer } = await import('vite');
  viteServer = await createServer({
    configFile: path.join(projectRoot, 'vite.config.ts'),
    server: {
      host: '127.0.0.1',
      port: 0,
      strictPort: true,
    },
  });

  await viteServer.listen();
  const address = viteServer.httpServer.address();
  if (!address || typeof address === 'string') {
    throw new Error('Vite did not provide a local HTTP address.');
  }

  const electronEnv = {
    ...env,
    ELECTRON_START_URL: `http://127.0.0.1:${address.port}`,
  };

  console.log('Starting MarginScope in its desktop window...');

  electronProcess = spawn(electronPath, ['electron/main.cjs'], {
    cwd: projectRoot,
    env: electronEnv,
    stdio: 'inherit',
  });

  electronProcess.on('error', (error) => {
    console.error('Unable to launch the MarginScope desktop app:', error);
    void close(1);
  });

  electronProcess.on('exit', (code) => {
    void close(code ?? 1);
  });
}

process.on('SIGINT', () => void close(0));
process.on('SIGTERM', () => void close(0));

start().catch(async (error) => {
  console.error('Unable to start the MarginScope desktop app:', error);
  await close(1);
});
