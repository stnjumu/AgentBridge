/**
 * AgentBridge Core — Unified Event Types
 *
 * Defines the standard event model shared across all AgentBridge components:
 * daemon, server, mobile client, and agent adapters.
 */

// ─── Agent Source ────────────────────────────────────────────

/** Identifies which agent tool produced an event */
export interface AgentSource {
  /** Agent tool type */
  type: AgentType;
  /** Human-readable agent name or session ID */
  name: string;
  /** Working directory or project name */
  project?: string;
  /** Machine hostname */
  hostname?: string;
}

export type AgentType =
  | 'cursor'
  | 'antigravity-ide'
  | 'antigravity-cli'
  | 'claude-code'
  | 'codex'
  | 'trae'
  | 'unknown';

// ─── Event Types ─────────────────────────────────────────────

export enum EventType {
  /** Agent requests user approval before proceeding (HITL) */
  APPROVAL_REQUEST = 'approval_request',
  /** Agent sends a notification (no response needed) */
  NOTIFICATION = 'notification',
  /** Agent waits for user text/choice input */
  INPUT_REQUEST = 'input_request',
  /** Agent reports its current status */
  STATUS_UPDATE = 'status_update',
}

export type NotificationLevel = 'info' | 'warning' | 'error' | 'success';

// ─── Event Payloads ──────────────────────────────────────────

export interface ApprovalRequestPayload {
  question: string;
  context?: string;
  options: string[];
  /** Optional diff content for code review */
  diff?: string;
}

export interface NotificationPayload {
  title: string;
  body: string;
  level: NotificationLevel;
}

export interface InputRequestPayload {
  prompt: string;
  type: 'text' | 'choice';
  choices?: string[];
}

export interface StatusUpdatePayload {
  status: 'working' | 'idle' | 'blocked' | 'error';
  summary: string;
  progress?: number;
}

export type EventPayload =
  | ApprovalRequestPayload
  | NotificationPayload
  | InputRequestPayload
  | StatusUpdatePayload;

// ─── Agent Event ─────────────────────────────────────────────

/** The unified event model — every agent interaction becomes one of these */
export interface AgentEvent {
  /** Unique event ID (UUID v4) */
  id: string;
  /** ISO 8601 timestamp */
  timestamp: string;
  /** Which agent produced this event */
  source: AgentSource;
  /** Event type */
  type: EventType;
  /** Event-specific payload */
  payload: EventPayload;
  /** Whether this event requires a user response */
  requiresResponse: boolean;
  /** Timeout in milliseconds for user response (0 = no timeout) */
  timeoutMs: number;
}

// ─── User Responses ──────────────────────────────────────────

export type ApprovalDecision = 'approve' | 'deny' | 'modify';

export interface EventResponse {
  /** ID of the event being responded to */
  eventId: string;
  /** ISO 8601 timestamp of response */
  timestamp: string;
  /** For approval requests */
  decision?: ApprovalDecision;
  /** User text input or feedback */
  input?: string;
  /** For 'modify' decisions — modified payload */
  modifiedPayload?: unknown;
}

// ─── Agent Status ────────────────────────────────────────────

/** Aggregate status of a connected agent, for the mobile dashboard */
export interface AgentStatus {
  source: AgentSource;
  status: 'working' | 'idle' | 'blocked' | 'error' | 'disconnected';
  summary: string;
  progress?: number;
  lastActivity: string;
  pendingEvents: number;
}
