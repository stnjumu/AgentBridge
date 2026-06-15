#!/usr/bin/env node
/**
 * AgentBridge Daemon — CLI Entry Point
 *
 * Usage:
 *   agentbridge                    Start MCP Server (stdio mode, for IDE integration)
 *   agentbridge config             Show current configuration
 *   agentbridge config set <k> <v> Set a configuration value
 *   agentbridge pair <code>        Pair with AgentBridge Server using a pairing code
 *   agentbridge health             Check connection to AgentBridge Server
 */

import { loadConfig, saveConfig } from './config.js';
import { startMcpServer } from './mcp-server.js';
import { BridgeHttpClient } from './http-client.js';

const args = process.argv.slice(2);
const command = args[0] ?? 'start';

async function main(): Promise<void> {
  const config = loadConfig();

  switch (command) {
    case 'start':
    case undefined: {
      // Default: start MCP Server in stdio mode
      await startMcpServer(config);
      break;
    }

    case 'config': {
      const subCommand = args[1];
      if (subCommand === 'set' && args[2] && args[3]) {
        const key = args[2] as keyof typeof config;
        let value: string | number = args[3];
        // Parse numeric values
        if (key === 'pollIntervalMs') {
          value = parseInt(value, 10);
        }
        saveConfig({ [key]: value });
        console.log(`✅ Set ${key} = ${value}`);
      } else {
        console.log('AgentBridge Daemon Configuration:');
        console.log(JSON.stringify(config, null, 2));
      }
      break;
    }

    case 'pair': {
      const pairingCode = args[1];
      if (!pairingCode) {
        console.error('Usage: agentbridge pair <pairing-code>');
        process.exit(1);
      }

      const client = new BridgeHttpClient(config);
      try {
        const result = await client.pair(pairingCode, config.agentName);
        if (result.success && result.token) {
          saveConfig({ authToken: result.token });
          console.log('✅ Paired successfully!');
          console.log(`   Token saved to config.`);
        } else {
          console.error(`❌ Pairing failed: ${result.error ?? 'Unknown error'}`);
        }
      } catch (err) {
        console.error(`❌ Connection error: ${(err as Error).message}`);
      }
      break;
    }

    case 'health': {
      const client = new BridgeHttpClient(config);
      try {
        const result = await client.health();
        console.log(`✅ Server is healthy`);
        console.log(`   Version: ${result.version}`);
        console.log(`   Time: ${result.timestamp}`);
      } catch (err) {
        console.error(`❌ Server unreachable: ${(err as Error).message}`);
      }
      break;
    }

    default:
      console.error(`Unknown command: ${command}`);
      console.log('Available commands: start, config, pair, health');
      process.exit(1);
  }
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
