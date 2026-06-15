/**
 * AgentBridge Core — Utility Functions
 */

import { randomUUID } from 'node:crypto';

/** Generate a unique event ID */
export function generateEventId(): string {
  return randomUUID();
}

/** Get current timestamp in ISO 8601 format */
export function now(): string {
  return new Date().toISOString();
}

/** Default poll interval in milliseconds */
export const DEFAULT_POLL_INTERVAL_MS = 2000;

/** Default event timeout in milliseconds (5 minutes) */
export const DEFAULT_EVENT_TIMEOUT_MS = 5 * 60 * 1000;

/** Maximum event timeout in milliseconds (30 minutes) */
export const MAX_EVENT_TIMEOUT_MS = 30 * 60 * 1000;

/** Version string */
export const VERSION = '0.1.0';
