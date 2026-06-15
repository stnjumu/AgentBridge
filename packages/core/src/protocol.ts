/**
 * AgentBridge Core — HTTP Communication Protocol
 *
 * Defines the REST API contract between daemon↔server and mobile↔server.
 * All communication is standard HTTP (no WebSocket/SSE long connections).
 */

import type {
  AgentEvent,
  AgentStatus,
  EventResponse,
} from './types.js';

// PushSubscriptionJSON is a DOM type — define it here for Node.js compatibility
export interface PushSubscriptionJSON {
  endpoint?: string;
  expirationTime?: number | null;
  keys?: Record<string, string>;
}

// ─── API Routes ──────────────────────────────────────────────

/** All REST API routes */
export const API_ROUTES = {
  // Auth
  AUTH_PAIR: '/api/auth/pair',
  AUTH_TOKEN: '/api/auth/token',

  // Events (daemon → server)
  EVENTS_SUBMIT: '/api/events',
  EVENTS_PENDING: '/api/events/pending',
  EVENTS_RESPOND: '/api/events/:id/respond',

  // Polling (daemon polls for responses)
  POLL_RESPONSE: '/api/poll/:eventId',

  // Agents
  AGENTS_STATUS: '/api/agents/status',
  AGENTS_HEARTBEAT: '/api/agents/heartbeat',

  // Push
  PUSH_SUBSCRIBE: '/api/push/subscribe',
  PUSH_UNSUBSCRIBE: '/api/push/unsubscribe',

  // Health
  HEALTH: '/api/health',
} as const;

// ─── Request / Response Types ────────────────────────────────

/** POST /api/auth/pair — Device pairing initiation */
export interface PairRequest {
  /** Pairing code (from QR or manual input) */
  pairingCode: string;
  /** Device info */
  deviceName: string;
  deviceType: 'mobile' | 'daemon';
}

export interface PairResponse {
  success: boolean;
  token?: string;
  userId?: string;
  error?: string;
}

/** POST /api/events — Daemon submits a new event */
export interface SubmitEventRequest {
  event: AgentEvent;
}

export interface SubmitEventResponse {
  success: boolean;
  eventId: string;
}

/** GET /api/events/pending — Mobile fetches pending events */
export interface PendingEventsResponse {
  events: AgentEvent[];
}

/** POST /api/events/:id/respond — Mobile submits response */
export interface SubmitResponseRequest {
  response: EventResponse;
}

export interface SubmitResponseResponse {
  success: boolean;
}

/** GET /api/poll/:eventId — Daemon polls for user response */
export interface PollResponseResult {
  /** Whether a response is available */
  ready: boolean;
  /** The user's response, if ready */
  response?: EventResponse;
}

/** POST /api/agents/heartbeat — Daemon sends heartbeat */
export interface HeartbeatRequest {
  source: AgentEvent['source'];
  status: AgentStatus['status'];
  summary: string;
  progress?: number;
}

/** GET /api/agents/status — Mobile fetches all agent statuses */
export interface AgentsStatusResponse {
  agents: AgentStatus[];
}

/** POST /api/push/subscribe — Mobile registers push subscription */
export interface PushSubscribeRequest {
  subscription: PushSubscriptionJSON;
}

/** GET /api/health — Health check */
export interface HealthResponse {
  status: 'ok';
  version: string;
  timestamp: string;
}
