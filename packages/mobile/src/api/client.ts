import type { AgentEvent, AgentStatus, EventResponse, ApprovalDecision } from '../types';

// ─────────────────────────────────────────────────────────────────────────────
// API Client for AgentBridge Server
// ─────────────────────────────────────────────────────────────────────────────

const CONFIG_KEY = 'agentbridge_config';

interface StoredConfig {
  serverUrl: string;
  token: string | null;
}

function getConfig(): StoredConfig {
  try {
    const raw = localStorage.getItem(CONFIG_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* ignore */ }
  return { serverUrl: '', token: null };
}

export function setServerUrl(url: string): void {
  const config = getConfig();
  config.serverUrl = url.replace(/\/+$/, '');
  localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
}

export function getServerUrl(): string {
  return getConfig().serverUrl;
}

export function setToken(token: string): void {
  const config = getConfig();
  config.token = token;
  localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
}

export function getToken(): string | null {
  return getConfig().token;
}

export function clearAuth(): void {
  localStorage.removeItem(CONFIG_KEY);
}

async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const config = getConfig();
  const baseUrl = config.serverUrl || '';
  const url = `${baseUrl}${path}`;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {}),
  };

  if (config.token) {
    headers['Authorization'] = `Bearer ${config.token}`;
  }

  const res = await fetch(url, {
    ...options,
    headers,
  });

  if (!res.ok) {
    const text = await res.text().catch(() => 'Unknown error');
    throw new ApiError(res.status, text);
  }

  return res.json();
}

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(`API Error ${status}: ${message}`);
    this.name = 'ApiError';
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// API Methods
// ─────────────────────────────────────────────────────────────────────────────

export async function fetchPendingEvents(): Promise<AgentEvent[]> {
  const data = await apiFetch<{ events: AgentEvent[] }>('/api/events/pending');
  return data.events;
}

export async function respondToEvent(
  eventId: string,
  decision: ApprovalDecision,
  input?: string,
): Promise<EventResponse> {
  const body: Partial<EventResponse> = {
    eventId,
    timestamp: new Date().toISOString(),
    decision,
  };
  if (input !== undefined) {
    body.input = input;
  }
  const data = await apiFetch<{ response: EventResponse }>(
    `/api/events/${eventId}/respond`,
    { method: 'POST', body: JSON.stringify(body) },
  );
  return data.response;
}

export async function fetchAgentStatuses(): Promise<AgentStatus[]> {
  const data = await apiFetch<{ agents: AgentStatus[] }>('/api/agents/status');
  return data.agents;
}

export async function pairDevice(
  pairingCode: string,
  deviceName: string,
): Promise<{ token: string; serverUrl: string; deviceId: string }> {
  const data = await apiFetch<{ token: string; serverUrl: string; deviceId: string }>(
    '/api/auth/pair',
    {
      method: 'POST',
      body: JSON.stringify({
        pairingCode,
        deviceName,
        deviceType: 'mobile',
      }),
    },
  );
  return data;
}

export async function registerPushSubscription(
  subscription: PushSubscriptionJSON,
): Promise<void> {
  await apiFetch('/api/push/subscribe', {
    method: 'POST',
    body: JSON.stringify({ subscription }),
  });
}

export async function checkHealth(): Promise<{
  status: string;
  version: string;
  timestamp: string;
}> {
  return apiFetch('/api/health');
}
