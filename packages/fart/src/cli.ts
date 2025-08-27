#!/usr/bin/env node

import { program } from 'commander';
import { startServer } from './server';
import { loadConfig } from './config';
import path from 'path';

program
  .name('fart')
  .description('Frontend Action Recording Testkit - Record user interactions and generate Playwright visual tests')
  .version('1.0.0');

program
  .command('dev')
  .description('Start the recording server in development mode')
  .option('-p, --port <port>', 'Port to run the server on', '3001')
  .option('-d, --dir <directory>', 'App directory to serve (defaults to current directory)')
  .action(async (options) => {
    try {
      const appDir = options.dir ? path.resolve(options.dir) : process.cwd();
      console.log(`🎯 Starting FART server for app in: ${appDir}`);

      // Set environment variable so server knows the app directory
      process.env.FART_APP_DIR = appDir;

      await startServer(appDir);
    } catch (error) {
      console.error('❌ Failed to start FART server:', error);
      process.exit(1);
    }
  });

program
  .command('config')
  .description('Show the current FART configuration')
  .option('-d, --dir <directory>', 'App directory to check (defaults to current directory)')
  .action(async (options) => {
    try {
      const appDir = options.dir ? path.resolve(options.dir) : process.cwd();
      const { config, configDir } = await loadConfig(undefined, appDir);

      console.log('🎯 FART Configuration:');
      console.log(`📁 Config directory: ${configDir}`);
      console.log(`📁 Test directory: ${config.testDir} (${path.resolve(configDir, config.testDir)})`);
      console.log(`🌐 Base URL: ${config.baseUrl}`);
      console.log(`🖥️  Server: http://${config.server?.host}:${config.server?.port}`);
      console.log(`🎭 Browser: ${config.playwright?.browser} (${config.playwright?.platform})`);
    } catch (error) {
      console.error('❌ Failed to load configuration:', error);
      process.exit(1);
    }
  });

program
  .command('init')
  .description('Initialize a new FART configuration file')
  .option('-d, --dir <directory>', 'Directory to create config in (defaults to current directory)')
  .action(async (options) => {
    try {
      const appDir = options.dir ? path.resolve(options.dir) : process.cwd();
      const configPath = path.join(appDir, 'fart.config.ts');

      if (require('fs').existsSync(configPath)) {
        console.log(`⚠️  FART config already exists at: ${configPath}`);
        return;
      }

      const configTemplate = `import { FartConfig } from 'fart';

const config: FartConfig = {
  // Directory where test files will be generated (relative to this config file)
  testDir: './tests',
  
  // Base URL of your application for recording
  baseUrl: 'http://localhost:3000',
  
  // Playwright settings
  playwright: {
    browser: 'chromium', // 'chromium' | 'firefox' | 'webkit'
    platform: '${process.platform}', // or 'darwin', 'linux', 'win32'
    screenshot: {
      fullPage: true,
      maxDiffPixels: 100,
      threshold: 0.2,
    },
  },
  
  // Recording server settings
  server: {
    port: 3001,
    host: 'localhost',
  },
};

export default config;
`;

      require('fs').writeFileSync(configPath, configTemplate);
      console.log(`✅ FART configuration created at: ${configPath}`);
      console.log(`💡 Edit the config file to customize your setup, then run: fart dev`);
    } catch (error) {
      console.error('❌ Failed to create configuration:', error);
      process.exit(1);
    }
  });

// Handle unknown commands
program.on('command:*', (operands) => {
  console.error(`❌ Unknown command: ${operands[0]}`);
  console.log('Available commands: dev, config, init');
  console.log('Run "fart --help" for more information.');
  process.exit(1);
});

// Parse command line arguments
program.parse();

// Show help if no command provided
if (!process.argv.slice(2).length) {
  program.outputHelp();
}
