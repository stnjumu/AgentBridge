/**
 * AgentBridge Daemon — Configuration Management
 */

import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';

export interface DaemonConfig {
  /** AgentBridge Server URL (internal or public domain) */
  serverUrl: string;
  /** Authentication token (obtained from device pairing) */
  authToken: string;
  /** Agent name shown in the mobile dashboard */
  agentName: string;
  /** Poll interval when waiting for responses (ms) */
  pollIntervalMs: number;
}

const CONFIG_DIR = join(homedir(), '.agentbridge');
const CONFIG_FILE = join(CONFIG_DIR, 'config.json');

const DEFAULT_CONFIG: DaemonConfig = {
  serverUrl: 'http://localhost:3100',
  authToken: '',
  agentName: 'default-agent',
  pollIntervalMs: 2000,
};

export function loadConfig(): DaemonConfig {
  if (!existsSync(CONFIG_FILE)) {
    return { ...DEFAULT_CONFIG };
  }
  try {
    const raw = readFileSync(CONFIG_FILE, 'utf-8');
    return { ...DEFAULT_CONFIG, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_CONFIG };
  }
}

export function saveConfig(config: Partial<DaemonConfig>): void {
  mkdirSync(CONFIG_DIR, { recursive: true });
  const existing = loadConfig();
  const merged = { ...existing, ...config };
  writeFileSync(CONFIG_FILE, JSON.stringify(merged, null, 2), 'utf-8');
}

export function getConfigDir(): string {
  return CONFIG_DIR;
}
