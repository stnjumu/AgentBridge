/**
 * AgentBridge — Antigravity Adapter
 *
 * This adapter exports the recommended Antigravity MCP configuration
 * and helper function to retrieve the Skill content.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));

export const antigravityMcpConfig = {
  mcpServers: {
    agentbridge: {
      command: 'npx',
      args: ['@agentbridge/daemon'],
      env: {
        AGENTBRIDGE_SERVER_URL: 'https://your-agentbridge-server.com',
        AGENTBRIDGE_AUTH_TOKEN: 'your-auth-token',
      },
    },
  },
};

export function getSkillContent(): string {
  try {
    const skillPath = join(__dirname, '../skills/agentbridge/SKILL.md');
    return readFileSync(skillPath, 'utf-8');
  } catch {
    return '';
  }
}
