import fs from 'fs';
import path from 'path';
import { DEFAULT_SELECTOR_ATTRIBUTES } from './selectorConfig';

export interface FartConfig {
  /** Directory where test files will be generated (relative to config file location) */
  testDir: string;

  /** Command to start the development server */
  command?: string;

  /** Base URL of the application for recording */
  baseUrl?: string;

  /** Test framework settings */
  playwright?: {
    /** Browser to use for baseline screenshots */
    browser?: 'chromium' | 'firefox' | 'webkit';

    /** Platform identifier for snapshot naming */
    platform?: string;

    /** Screenshot options */
    screenshot?: {
      fullPage?: boolean;
      maxDiffPixels?: number;
      threshold?: number;
      /** When true, takes screenshots of specific elements when available, otherwise full page */
      elementSpecific?: boolean;
    };
  };

  /** Server configuration */
  server?: {
    /** Port for the recording server */
    port?: number;

    /** Host for the recording server */
    host?: string;
  };

  /** Selector configuration */
  selector?: {
    /**
     * Patterns to use for element selectors (in priority order after id and className)
     * Supports wildcard patterns (e.g., 'data-*' matches any data attribute)
     * Special pattern 'text' matches element's text content
     * Default: ['data-*', 'aria-label', 'placeholder', 'alt', 'name', 'title', 'text']
     */
    attributes?: string[];
  };

  /** Timing configuration for test execution */
  timing?: {
    /** Minimum timeout between actions in ms (prevents too-fast replays) */
    minTimeout?: number;

    /** Minimum timeout before screenshots in ms */
    minScreenshotDelay?: number;

    /** Multiplier for recorded timing (1.0 = exact, >1.0 = slower, <1.0 = faster) */
    timingMultiplier?: number;

    /** Maximum timeout cap in ms (prevents excessive waits) */
    maxTimeout?: number;
  };
}

const DEFAULT_CONFIG: FartConfig = {
  testDir: './tests',
  baseUrl: 'http://localhost:3000',
  playwright: {
    browser: 'chromium',
    platform: process.platform === 'darwin' ? 'darwin' : process.platform,
    screenshot: {
      fullPage: true,
      maxDiffPixels: 100,
      threshold: 0.2,
      elementSpecific: true,
    },
  },
  server: {
    port: 3001,
    host: 'localhost',
  },
  selector: {
    attributes: [...DEFAULT_SELECTOR_ATTRIBUTES],
  },
  timing: {
    minTimeout: 100, // Minimum 100ms between actions
    minScreenshotDelay: 200, // Minimum 200ms before screenshots
    timingMultiplier: 1.0, // Use exact recorded timing
    maxTimeout: 10000, // Cap at 10 seconds
  },
};

/**
 * Load FART configuration from fart.config.ts or fart.config.js
 */
export async function loadConfig(configPath?: string, appDir?: string): Promise<{ config: FartConfig; configDir: string }> {
  let resolvedConfigPath: string;
  let configDir: string;

  // If appDir is provided (from environment or parameter), use that as the starting point
  const searchStartDir = appDir ?? process.env.FART_APP_DIR ?? process.cwd();

  if (configPath) {
    resolvedConfigPath = path.resolve(searchStartDir, configPath);
    configDir = path.dirname(resolvedConfigPath);
  } else {
    // Look for config file starting from the app directory, not the FART package directory
    configDir = findConfigDir(searchStartDir);
    const configFiles = ['fart.config.ts', 'fart.config.js', 'fart.config.mjs'];

    resolvedConfigPath = '';
    for (const configFile of configFiles) {
      const candidatePath = path.join(configDir, configFile);
      if (fs.existsSync(candidatePath)) {
        resolvedConfigPath = candidatePath;
        break;
      }
    }
  }

  if (!resolvedConfigPath || !fs.existsSync(resolvedConfigPath)) {
    console.log(`⚙️ No fart.config found in ${searchStartDir}, using defaults`);
    return {
      config: DEFAULT_CONFIG,
      configDir: searchStartDir,
    };
  }

  try {
    console.log(`⚙️ Loading FART config from: ${resolvedConfigPath}`);

    // Use dynamic import to support both TS and JS configs
    const configModule = await import(/* webpackIgnore: true */ resolvedConfigPath);
    const userConfig = configModule.default ?? configModule;

    // Merge user config with defaults
    const config: FartConfig = {
      ...DEFAULT_CONFIG,
      ...userConfig,
      playwright: {
        ...DEFAULT_CONFIG.playwright,
        ...userConfig.playwright,
        screenshot: {
          ...DEFAULT_CONFIG.playwright?.screenshot,
          ...userConfig.playwright?.screenshot,
        },
      },
      server: {
        ...DEFAULT_CONFIG.server,
        ...userConfig.server,
      },
      selector: {
        ...DEFAULT_CONFIG.selector,
        ...userConfig.selector,
      },
    };

    console.log(`✅ FART config loaded successfully`);
    console.log(`📁 Test directory: ${config.testDir} (relative to ${configDir})`);

    return { config, configDir };
  } catch (error) {
    console.error(`❌ Failed to load config from ${resolvedConfigPath}:`, error);
    console.log('⚙️ Falling back to default configuration');
    return {
      config: DEFAULT_CONFIG,
      configDir,
    };
  }
}

/**
 * Find directory containing FART config by walking up from current directory
 */
function findConfigDir(startDir: string = process.cwd()): string {
  let currentDir = startDir;

  while (currentDir !== path.dirname(currentDir)) {
    const configFiles = ['fart.config.ts', 'fart.config.js', 'fart.config.mjs'];

    for (const configFile of configFiles) {
      if (fs.existsSync(path.join(currentDir, configFile))) {
        return currentDir;
      }
    }

    currentDir = path.dirname(currentDir);
  }

  // If no config found, return the starting directory
  return startDir;
}

/**
 * Resolve test directory path relative to config location
 */
export function resolveTestDir(config: FartConfig, configDir: string): string {
  return path.resolve(configDir, config.testDir);
}
