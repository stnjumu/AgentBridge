/**
 * AgentBridge Daemon — MCP Server
 *
 * Registers as an MCP Server that Cursor / Antigravity can connect to.
 * Provides tools for agents to send notifications, request approvals,
 * and wait for user input from the mobile PWA.
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import {
  EventType,
  generateEventId,
  now,
  DEFAULT_EVENT_TIMEOUT_MS,
} from '@agentbridge/core';
import type { AgentEvent, AgentSource } from '@agentbridge/core';
import { BridgeHttpClient } from './http-client.js';
import type { DaemonConfig } from './config.js';

export function createMcpServer(config: DaemonConfig): McpServer {
  const server = new McpServer({
    name: 'agentbridge',
    version: '0.1.0',
  });

  const httpClient = new BridgeHttpClient(config);

  // Determine the agent source from the config
  const agentSource: AgentSource = {
    type: 'cursor', // default, will be overridden by adapter
    name: config.agentName,
    hostname: undefined,
  };

  // ─── Tool: notify ──────────────────────────────────────

  server.tool(
    'agentbridge_notify',
    'Send a notification to the user\'s phone. Use this to inform the user about task completion, errors, or important updates.',
    {
      title: z.string().describe('Notification title'),
      body: z.string().describe('Notification body message'),
      level: z
        .enum(['info', 'warning', 'error', 'success'])
        .default('info')
        .describe('Notification severity level'),
    },
    async ({ title, body, level }) => {
      const event: AgentEvent = {
        id: generateEventId(),
        timestamp: now(),
        source: agentSource,
        type: EventType.NOTIFICATION,
        payload: { title, body, level },
        requiresResponse: false,
        timeoutMs: 0,
      };

      try {
        await httpClient.submitEvent(event);
        return {
          content: [
            {
              type: 'text' as const,
              text: `✅ Notification sent: "${title}"`,
            },
          ],
        };
      } catch (err) {
        return {
          content: [
            {
              type: 'text' as const,
              text: `❌ Failed to send notification: ${(err as Error).message}`,
            },
          ],
          isError: true,
        };
      }
    },
  );

  // ─── Tool: requestApproval ─────────────────────────────

  server.tool(
    'agentbridge_request_approval',
    'Request approval from the user via their phone. The tool will BLOCK until the user responds (approve/deny/modify) or the request times out. Use this before performing risky operations, making important decisions, or when you want the user to review your plan.',
    {
      question: z
        .string()
        .describe('What you are asking the user to approve'),
      context: z
        .string()
        .optional()
        .describe('Additional context (diff, plan summary, code changes)'),
      options: z
        .array(z.string())
        .default(['approve', 'deny'])
        .describe('Available response options'),
      timeoutMinutes: z
        .number()
        .default(5)
        .describe('How many minutes to wait for response before timing out'),
    },
    async ({ question, context, options, timeoutMinutes }) => {
      const timeoutMs = Math.min(
        timeoutMinutes * 60 * 1000,
        DEFAULT_EVENT_TIMEOUT_MS,
      );

      const event: AgentEvent = {
        id: generateEventId(),
        timestamp: now(),
        source: agentSource,
        type: EventType.APPROVAL_REQUEST,
        payload: { question, context: context ?? '', options },
        requiresResponse: true,
        timeoutMs,
      };

      try {
        await httpClient.submitEvent(event);

        // Block: poll server until user responds or timeout
        const response = await httpClient.waitForResponse(
          event.id,
          timeoutMs,
          config.pollIntervalMs,
        );

        if (!response) {
          return {
            content: [
              {
                type: 'text' as const,
                text: `⏰ Approval request timed out after ${timeoutMinutes} minutes. The user did not respond. You may proceed with a safe default action or ask again.`,
              },
            ],
          };
        }

        const decisionText = response.decision ?? 'no decision';
        const feedbackText = response.input
          ? `\nUser feedback: ${response.input}`
          : '';

        return {
          content: [
            {
              type: 'text' as const,
              text: `📱 User responded: **${decisionText}**${feedbackText}`,
            },
          ],
        };
      } catch (err) {
        return {
          content: [
            {
              type: 'text' as const,
              text: `❌ Failed to send approval request: ${(err as Error).message}`,
            },
          ],
          isError: true,
        };
      }
    },
  );

  // ─── Tool: waitForInput ────────────────────────────────

  server.tool(
    'agentbridge_wait_for_input',
    'Wait for the user to provide text input or make a choice from their phone. Blocks until the user responds.',
    {
      prompt: z.string().describe('What to ask the user'),
      type: z
        .enum(['text', 'choice'])
        .default('text')
        .describe('Input type'),
      choices: z
        .array(z.string())
        .optional()
        .describe('Available choices (required if type is "choice")'),
      timeoutMinutes: z
        .number()
        .default(5)
        .describe('Timeout in minutes'),
    },
    async ({ prompt, type, choices, timeoutMinutes }) => {
      const timeoutMs = Math.min(
        timeoutMinutes * 60 * 1000,
        DEFAULT_EVENT_TIMEOUT_MS,
      );

      const event: AgentEvent = {
        id: generateEventId(),
        timestamp: now(),
        source: agentSource,
        type: EventType.INPUT_REQUEST,
        payload: { prompt, type, choices },
        requiresResponse: true,
        timeoutMs,
      };

      try {
        await httpClient.submitEvent(event);

        const response = await httpClient.waitForResponse(
          event.id,
          timeoutMs,
          config.pollIntervalMs,
        );

        if (!response) {
          return {
            content: [
              {
                type: 'text' as const,
                text: `⏰ Input request timed out after ${timeoutMinutes} minutes.`,
              },
            ],
          };
        }

        return {
          content: [
            {
              type: 'text' as const,
              text: `📱 User input: ${response.input ?? '(empty)'}`,
            },
          ],
        };
      } catch (err) {
        return {
          content: [
            {
              type: 'text' as const,
              text: `❌ Failed: ${(err as Error).message}`,
            },
          ],
          isError: true,
        };
      }
    },
  );

  // ─── Tool: reportStatus ────────────────────────────────

  server.tool(
    'agentbridge_report_status',
    'Report your current status to the user\'s phone dashboard. Use this to keep the user informed of your progress, especially during long-running tasks.',
    {
      status: z
        .enum(['working', 'idle', 'blocked', 'error'])
        .describe('Current agent status'),
      summary: z
        .string()
        .describe('Brief summary of what you are doing'),
      progress: z
        .number()
        .min(0)
        .max(100)
        .optional()
        .describe('Progress percentage (0-100)'),
    },
    async ({ status, summary, progress }) => {
      try {
        await httpClient.sendHeartbeat(agentSource, status, summary);
        return {
          content: [
            {
              type: 'text' as const,
              text: `📊 Status reported: ${status} — ${summary}${progress !== undefined ? ` (${progress}%)` : ''}`,
            },
          ],
        };
      } catch (err) {
        return {
          content: [
            {
              type: 'text' as const,
              text: `❌ Failed: ${(err as Error).message}`,
            },
          ],
          isError: true,
        };
      }
    },
  );

  return server;
}

/** Start the MCP Server with stdio transport */
export async function startMcpServer(config: DaemonConfig): Promise<void> {
  const server = createMcpServer(config);
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('[AgentBridge] MCP Server started (stdio transport)');
}
