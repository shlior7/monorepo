import express from 'express';
import bodyParser from 'body-parser';
import { generateVitestTest } from './recorder';
import { loadConfig } from './config';

export async function startServer(appDir?: string) {
  // Use appDir parameter, environment variable, or current directory
  const targetAppDir = appDir || process.env.FART_APP_DIR;
  const { config, configDir } = await loadConfig(undefined, targetAppDir);

  console.log(`🎯 FART serving app in: ${configDir}`);
  const app = express();

  // Enable CORS for all routes
  app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');

    // Handle preflight requests
    if (req.method === 'OPTIONS') {
      res.sendStatus(200);
    } else {
      next();
    }
  });

  app.use(bodyParser.json({ limit: '50mb' }));

  app.post('/save-recording', async (req, res) => {
    try {
      const data = req.body;
      const file = await generateVitestTest(data, targetAppDir);
      res.json({ file });
    } catch (error) {
      console.error('Error generating test:', error);
      res.status(500).json({ error: 'Failed to generate test' });
    }
  });

  const port = config.server?.port || 3001;
  const host = config.server?.host || 'localhost';

  const server = app.listen(port, () => {
    console.log(`🚀 FART (Frontend Action Recording Testkit) server running on http://${host}:${port}`);
    console.log('💡 Ready to record visual tests!');

    if (process.env.NODE_ENV === 'development') {
      console.log('🔥 Hot reload enabled - server will restart on code changes');
    }
  });

  // Handle graceful shutdown
  const gracefulShutdown = () => {
    console.log('\n🛑 Received shutdown signal, closing server gracefully...');

    server.close(() => {
      console.log('📡 Server closed.');
      process.exit(0);
    });

    // Force shutdown after 5 seconds
    setTimeout(() => {
      console.log('🔨 Force shutting down server...');
      process.exit(1);
    }, 5000);
  };

  process.on('SIGTERM', gracefulShutdown);
  process.on('SIGINT', gracefulShutdown);

  return server;
}
