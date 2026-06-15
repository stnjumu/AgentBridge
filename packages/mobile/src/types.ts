// ─────────────────────────────────────────────────────────────────────────────
// AgentBridge Core Types (inlined to avoid build-order dependency on @agentbridge/core)
// ─────────────────────────────────────────────────────────────────────────────

export enum EventType {
  APPROVAL_REQUEST = 'approval_request',
  NOTIFICATION = 'notification',
  INPUT_REQUEST = 'input_request',
  STATUS_UPDATE = 'status_update',
}

export type AgentType = 'cursor' | 'copilot' | 'windsurf' | 'custom' | string;

export type ApprovalDecision = 'approved' | 'denied' | 'modified';

export interface AgentSource {
  type: AgentType;
  name: string;
  project?: string;
  hostname?: string;
}

export interface ApprovalPayload {
  title: string;
  description: string;
  diff?: string;
  command?: string;
  filePath?: string;
  riskLevel?: 'low' | 'medium' | 'high' | 'critical';
}

export interface NotificationPayload {
  title: string;
  message: string;
  level?: 'info' | 'warning' | 'error' | 'success';
}

export interface InputRequestPayload {
  question: string;
  context?: string;
  options?: string[];
  inputType?: 'text' | 'choice' | 'confirm';
}

export type EventPayload = ApprovalPayload | NotificationPayload | InputRequestPayload | Record<string, unknown>;

export interface AgentEvent {
  id: string;
  timestamp: string;
  source: AgentSource;
  type: EventType;
  payload: EventPayload;
  requiresResponse: boolean;
  timeoutMs: number;
}

export interface EventResponse {
  eventId: string;
  timestamp: string;
  decision?: ApprovalDecision;
  input?: string;
  modifiedPayload?: unknown;
}

export interface AgentStatus {
  source: AgentSource;
  status: 'working' | 'idle' | 'blocked' | 'error' | 'disconnected';
  summary: string;
  progress?: number;
  lastActivity: string;
  pendingEvents: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// PWA-specific types
// ─────────────────────────────────────────────────────────────────────────────

export type TabId = 'dashboard' | 'approvals' | 'settings';

export interface PairRequest {
  pairingCode: string;
  deviceName: string;
  deviceType: 'mobile';
}

export interface PairResponse {
  token: string;
  serverUrl: string;
  deviceId: string;
}

export interface AppConfig {
  serverUrl: string;
  token: string | null;
  deviceId: string | null;
  pushEnabled: boolean;
  pollIntervalMs: number;
}
