#!/usr/bin/env tsx
import { startServer } from './server';

// Start the server when this file is run directly
startServer().catch((error: unknown) => {
  console.error('Failed to start FART server:', error);
  process.exit(1);
});
