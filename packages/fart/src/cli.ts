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
  .command('start')
  .description('Start FART server and your production server with recording enabled')
  .option('-p, --port <port>', 'Port to run the FART server on', '3001')
  .option('-d, --dir <directory>', 'App directory to serve (defaults to current directory)')
  .option('--server-command <command>', 'Custom server command (default: yarn start)')
  .option('--skip-build', 'Skip the build step before starting')
  .action(async (options) => {
    try {
      const appDir = options.dir ? path.resolve(options.dir) : process.cwd();
      console.log(`🚀 Starting FART in production mode...`);
      console.log(`📁 App directory: ${appDir}`);

      // Set environment variable so server knows the app directory
      process.env.FART_APP_DIR = appDir;

      // Start FART server (don't await, let it run in background)
      console.log(`\n🎯 [FART Server] Starting on port ${options.port}...`);
      startServer(appDir).catch((error: unknown) => {
        console.error('❌ FART server error:', error);
      });

      // Give the FART server a moment to start
      await new Promise((resolve) => setTimeout(resolve, 1000));

      // Load playwright config to get webServer command
      let serverCommand = options.serverCommand;

      if (!serverCommand) {
        // Try to load from playwright.config.ts webServer
        try {
          const { devServerManager } = await import('./utils/dev-server-manager');
          const webServerConfig = await devServerManager.loadWebServerConfig(appDir);
          if (webServerConfig?.command) {
            serverCommand = webServerConfig.command;
            console.log(`✅ Using webServer command from playwright.config.ts: ${serverCommand}`);
          }
        } catch (error) {
          console.log('⚠️  Could not load playwright.config.ts webServer, trying fart.config.js...');
        }
      }

      if (!serverCommand) {
        // Fallback to fart.config.js
        const { config } = await loadConfig(undefined, appDir);
        serverCommand = config.command;
        if (serverCommand) {
          console.log(`✅ Using command from fart.config.js: ${serverCommand}`);
        }
      }

      if (!serverCommand) {
        // Final fallback to yarn/npm start
        const fs = await import('fs');
        const yarnLockExists = fs.existsSync(path.join(appDir, 'yarn.lock'));
        const pnpmLockExists = fs.existsSync(path.join(appDir, 'pnpm-lock.yaml'));
        const npmLockExists = fs.existsSync(path.join(appDir, 'package-lock.json'));

        if (yarnLockExists) {
          serverCommand = 'yarn start';
        } else if (pnpmLockExists) {
          serverCommand = 'pnpm start';
        } else if (npmLockExists) {
          serverCommand = 'npm start';
        } else {
          serverCommand = 'npm start';
        }
        console.log(`✅ Using default: ${serverCommand}`);
      }

      if (!serverCommand) {
        console.error('❌ No server command found. Please specify with --server-command');
        process.exit(1);
      }

      const { spawn, spawnSync } = await import('child_process');

      // Build the app first unless --skip-build is specified
      if (!options.skipBuild) {
        console.log(`\n🔨 Building app with FART recording enabled...`);

        // Auto-detect build command from package.json
        const fs = await import('fs');
        const packageJsonPath = path.join(appDir, 'package.json');
        let buildCommand = 'yarn build'; // Default

        if (fs.existsSync(packageJsonPath)) {
          try {
            const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf-8'));
            if (packageJson.scripts?.build) {
              const yarnLockExists = fs.existsSync(path.join(appDir, 'yarn.lock'));
              const pnpmLockExists = fs.existsSync(path.join(appDir, 'pnpm-lock.yaml'));
              const npmLockExists = fs.existsSync(path.join(appDir, 'package-lock.json'));

              if (yarnLockExists) {
                buildCommand = 'yarn build';
              } else if (pnpmLockExists) {
                buildCommand = 'pnpm build';
              } else if (npmLockExists) {
                buildCommand = 'npm run build';
              }
            }
          } catch {
            console.warn('⚠️ Failed to detect build command, using default:', buildCommand);
          }
        }

        console.log(`🔨 Running: ${buildCommand}`);
        const [buildCmd, ...buildArgs] = buildCommand.split(' ');
        const buildResult = spawnSync(buildCmd, buildArgs, {
          cwd: appDir,
          stdio: 'inherit',
          shell: true,
          env: {
            ...process.env,
            NEXT_PUBLIC_RECORD_VISUAL: 'true',
            RECORD_VISUAL: 'true',
          },
        });

        if (buildResult.status !== 0) {
          console.error(`\n❌ Build failed with exit code ${buildResult.status}`);
          console.error('Cannot start dev server without a successful build.');
          process.exit(buildResult.status ?? 1);
        }

        console.log(`✅ Build completed successfully\n`);
      } else {
        console.log(`⏭️  Skipping build step (--skip-build flag set)\n`);
      }

      console.log(`💻 [Production Server] Running: ${serverCommand}`);
      console.log(`🎬 Recording mode enabled (NEXT_PUBLIC_RECORD_VISUAL=true)\n`);

      // Start the production server with RECORD_VISUAL environment variable
      const [command, ...args] = serverCommand.split(' ');
      const devProcess = spawn(command, args, {
        cwd: appDir,
        stdio: 'inherit',
        shell: true,
        env: {
          ...process.env,
          NEXT_PUBLIC_RECORD_VISUAL: 'true',
          RECORD_VISUAL: 'true',
        },
      });

      // Handle process cleanup
      const cleanup = () => {
        console.log('\n\n🛑 Shutting down...');
        devProcess.kill();
        process.exit(0);
      };

      process.on('SIGINT', cleanup);
      process.on('SIGTERM', cleanup);

      devProcess.on('exit', (code) => {
        console.log(`\n💻 Production server exited with code ${code}`);
        process.exit(code ?? 0);
      });
    } catch (error) {
      console.error('❌ Failed to start FART production mode:', error);
      process.exit(1);
    }
  });

program
  .command('build')
  .description('Build your app with FART recording enabled')
  .option('-d, --dir <directory>', 'App directory to build (defaults to current directory)')
  .option('--build-command <command>', 'Custom build command (default: auto-detect from package.json)')
  .action(async (options) => {
    try {
      const appDir = options.dir ? path.resolve(options.dir) : process.cwd();
      console.log(`🔨 Building app with FART recording enabled...`);
      console.log(`📁 App directory: ${appDir}`);

      let buildCommand = options.buildCommand;

      if (!buildCommand) {
        // Try to read package.json to find the build script
        const fs = await import('fs');
        const packageJsonPath = path.join(appDir, 'package.json');
        if (fs.existsSync(packageJsonPath)) {
          try {
            const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf-8'));
            if (packageJson.scripts?.build) {
              // Detect package manager
              const yarnLockExists = fs.existsSync(path.join(appDir, 'yarn.lock'));
              const pnpmLockExists = fs.existsSync(path.join(appDir, 'pnpm-lock.yaml'));
              const npmLockExists = fs.existsSync(path.join(appDir, 'package-lock.json'));

              if (yarnLockExists) {
                buildCommand = 'yarn build';
              } else if (pnpmLockExists) {
                buildCommand = 'pnpm build';
              } else if (npmLockExists) {
                buildCommand = 'npm run build';
              } else {
                buildCommand = 'npm run build'; // Default fallback
              }
            }
          } catch (error) {
            console.error('⚠️ Failed to read package.json:', error);
          }
        }
      }

      if (!buildCommand) {
        console.error('❌ No build command found. Please specify with --build-command or add a "build" script to package.json');
        process.exit(1);
      }

      console.log(`🔨 Running: ${buildCommand}`);
      console.log(`🎬 Recording mode enabled (NEXT_PUBLIC_RECORD_VISUAL=true)\n`);

      // Run the build command with RECORD_VISUAL environment variable
      const { spawn } = await import('child_process');
      const [command, ...args] = buildCommand.split(' ');
      const buildProcess = spawn(command, args, {
        cwd: appDir,
        stdio: 'inherit',
        shell: true,
        env: {
          ...process.env,
          NEXT_PUBLIC_RECORD_VISUAL: 'true',
          RECORD_VISUAL: 'true',
        },
      });

      buildProcess.on('exit', (code) => {
        if (code === 0) {
          console.log('\n✅ Build completed successfully with FART recording enabled');
        } else {
          console.error(`\n❌ Build failed with exit code ${code}`);
        }
        process.exit(code ?? 0);
      });
    } catch (error) {
      console.error('❌ Failed to build:', error);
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
  console.log('Available commands: dev, build, config, init');
  console.log('Run "fart --help" for more information.');
  process.exit(1);
});

// Parse command line arguments
program.parse();

// Show help if no command provided
if (!process.argv.slice(2).length) {
  program.outputHelp();
}
