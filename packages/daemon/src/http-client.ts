/**
 * AgentBridge Daemon — HTTP Client
 *
 * Communicates with the AgentBridge Server via standard HTTP requests.
 * No WebSocket / long connections — uses short polling for response retrieval.
 */

import type {
  AgentEvent,
  EventResponse,
  AgentStatus,
} from '@agentbridge/core';
import type {
  SubmitEventResponse,
  PollResponseResult,
  PairResponse,
  HealthResponse,
} from '@agentbridge/core';
import type { DaemonConfig } from './config.js';

export class BridgeHttpClient {
  private baseUrl: string;
  private authToken: string;

  constructor(config: DaemonConfig) {
    this.baseUrl = config.serverUrl.replace(/\/$/, '');
    this.authToken = config.authToken;
  }

  private async request<T>(
    method: string,
    path: string,
    body?: unknown,
  ): Promise<T> {
    const url = `${this.baseUrl}${path}`;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (this.authToken) {
      headers['Authorization'] = `Bearer ${this.authToken}`;
    }

    const res = await fetch(url, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(`HTTP ${res.status} ${res.statusText}: ${text}`);
    }

    return res.json() as Promise<T>;
  }

  /** Submit a new event to the server */
  async submitEvent(event: AgentEvent): Promise<SubmitEventResponse> {
    return this.request<SubmitEventResponse>('POST', '/api/events', { event });
  }

  /** Poll for a user response to a specific event */
  async pollResponse(eventId: string): Promise<PollResponseResult> {
    return this.request<PollResponseResult>('GET', `/api/poll/${eventId}`);
  }

  /**
   * Poll repeatedly until a response is available or timeout.
   * This is the core blocking mechanism for MCP tools like requestApproval.
   */
  async waitForResponse(
    eventId: string,
    timeoutMs: number,
    pollIntervalMs: number,
  ): Promise<EventResponse | null> {
    const deadline = Date.now() + timeoutMs;

    while (Date.now() < deadline) {
      try {
        const result = await this.pollResponse(eventId);
        if (result.ready && result.response) {
          return result.response;
        }
      } catch (err) {
        // Network error — continue polling
        console.error('[AgentBridge] Poll error:', (err as Error).message);
      }

      // Wait before next poll
      await new Promise((resolve) => setTimeout(resolve, pollIntervalMs));
    }

    return null; // Timed out
  }

  /** Send a heartbeat / status update */
  async sendHeartbeat(
    source: AgentEvent['source'],
    status: AgentStatus['status'],
    summary: string,
  ): Promise<void> {
    await this.request('POST', '/api/agents/heartbeat', {
      source,
      status,
      summary,
    });
  }

  /** Pair this daemon with the server (returns auth token) */
  async pair(
    pairingCode: string,
    deviceName: string,
  ): Promise<PairResponse> {
    return this.request<PairResponse>('POST', '/api/auth/pair', {
      pairingCode,
      deviceName,
      deviceType: 'daemon',
    });
  }

  /** Health check */
  async health(): Promise<HealthResponse> {
    return this.request<HealthResponse>('GET', '/api/health');
  }
}
