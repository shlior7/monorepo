import express from 'express';
import bodyParser from 'body-parser';
import { generateTest } from './test-generator';
import { loadConfig } from './config';
import type { RecordedAction, GenerateAssertionRequest, GenerateAssertionResponse } from './types/actions';
import { generateAssertion } from './utils/assertion-runner';

export async function startServer(appDir?: string) {
  // Use appDir parameter, environment variable, or current directory
  const targetAppDir = appDir ?? process.env.FART_APP_DIR;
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

  app.post('/generate-action', async (req, res) => {
    try {
      const { action } = req.body;

      // Validate and enrich the action (add warnings, suggestions, etc.)
      const enrichedAction = await validateAndEnrichAction(action);

      res.json({ action: enrichedAction });
    } catch (error) {
      console.error('Error validating action:', error);
      res.status(500).json({ error: 'Failed to validate action' });
    }
  });

  app.post('/generate-assertion', async (req, res) => {
    try {
      const request = req.body as GenerateAssertionRequest;

      console.log('📸 Generating assertion...');
      console.log(`   Actions: ${request.actions.length}`);
      console.log(`   Element: ${request.selectedElement.locatorType}="${request.selectedElement.locator}"`);
      console.log(`   Type: ${request.assertionType}`);

      // Run Playwright test to generate assertion
      const assertion = await generateAssertion(request, targetAppDir ?? configDir);

      const response: GenerateAssertionResponse = {
        success: true,
        assertion,
      };

      res.json(response);
    } catch (error) {
      console.error('❌ Error generating assertion:', error);
      const response: GenerateAssertionResponse = {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to generate assertion',
      };
      res.status(500).json(response);
    }
  });

  // Helper function to validate and enrich actions
  async function validateAndEnrichAction(action: RecordedAction): Promise<RecordedAction> {
    // For now, just return the action as-is
    // In the future, this could:
    // - Validate that the locator is unique
    // - Add warnings if the locator is fragile
    // - Suggest better locators
    // - Add smart waits based on element type
    return action;
  }

  app.post('/save-recording', async (req, res) => {
    try {
      const data = req.body;
      const file = await generateTest(data, targetAppDir);
      res.json({ file });
    } catch (error) {
      console.error('Error generating test:', error);
      res.status(500).json({ error: 'Failed to generate test' });
    }
  });

  const port = config.server?.port ?? 3001;
  const host = config.server?.host ?? 'localhost';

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
