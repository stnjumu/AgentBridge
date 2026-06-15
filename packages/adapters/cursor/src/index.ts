/**
 * AgentBridge — Cursor Adapter
 *
 * This adapter doesn't implement custom logic; the MCP tools are provided
 * by the daemon's MCP Server. This module exports the recommended
 * Cursor MCP configuration and .cursorrules template.
 */

/**
 * Recommended MCP configuration for Cursor IDE.
 * Add this to your project's .cursor/mcp.json or global ~/.cursor/mcp.json
 */
export const cursorMcpConfig = {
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

/**
 * Recommended .cursorrules content for AgentBridge integration.
 * Instructs the Cursor agent to use AgentBridge tools at key decision points.
 */
export const cursorrules = `
# AgentBridge Integration

You have access to AgentBridge tools for communicating with the user's mobile phone.
Use these tools to keep the user informed and to get approval for important decisions.

## Rules

1. **Before risky operations** (deleting files, modifying configs, running destructive commands):
   - Call \`agentbridge_request_approval\` and wait for the user's response
   - If denied, explain alternatives and ask for guidance

2. **After completing major tasks**:
   - Call \`agentbridge_notify\` with level "success" to inform the user

3. **When encountering errors**:
   - Call \`agentbridge_notify\` with level "error" to alert the user

4. **For long-running tasks** (>2 minutes):
   - Call \`agentbridge_report_status\` periodically with progress updates

5. **When you need clarification**:
   - Call \`agentbridge_wait_for_input\` instead of guessing

## Example Usage

- Before deleting files: \`agentbridge_request_approval({ question: "Delete 5 test fixtures?", context: "files: test/a.ts, test/b.ts..." })\`
- Task complete: \`agentbridge_notify({ title: "Build complete", body: "All 42 tests passing", level: "success" })\`
- Error: \`agentbridge_notify({ title: "Build failed", body: "TypeScript error in auth.ts:42", level: "error" })\`
`.trim();
