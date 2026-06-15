/**
 * AgentBridge Server — In-Memory Store (MVP)
 *
 * Simple in-memory store for events, responses, and agent statuses.
 * For MVP, this avoids SQLite setup complexity. Can be replaced with
 * SQLite/Redis for production.
 */

import type { AgentEvent, EventResponse, AgentStatus } from '@agentbridge/core';
import type { PushSubscriptionJSON } from '@agentbridge/core';

/** Stored event with response slot */
interface StoredEvent {
  event: AgentEvent;
  response?: EventResponse;
  createdAt: number;
}

/** Stored agent status */
interface StoredAgentStatus extends AgentStatus {
  lastHeartbeat: number;
}

export class Store {
  private events = new Map<string, StoredEvent>();
  private agents = new Map<string, StoredAgentStatus>();
  private pushSubscriptions = new Map<string, PushSubscriptionJSON>();
  private pairingCodes = new Map<string, { userId: string; expiresAt: number }>();

  // 30-minute TTL for events
  private readonly EVENT_TTL_MS = 30 * 60 * 1000;
  // 5-minute heartbeat TTL
  private readonly HEARTBEAT_TTL_MS = 5 * 60 * 1000;

  constructor() {
    // Periodic cleanup every minute
    setInterval(() => this.cleanup(), 60_000);
  }

  // ─── Events ──────────────────────────────────────────────

  addEvent(event: AgentEvent): void {
    this.events.set(event.id, {
      event,
      createdAt: Date.now(),
    });
  }

  getEvent(eventId: string): StoredEvent | undefined {
    return this.events.get(eventId);
  }

  /** Get all pending events (those requiring response but not yet responded to) */
  getPendingEvents(): AgentEvent[] {
    const pending: AgentEvent[] = [];
    for (const stored of this.events.values()) {
      if (stored.event.requiresResponse && !stored.response) {
        pending.push(stored.event);
      }
    }
    // Sort by timestamp, newest first
    pending.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
    return pending;
  }

  /** Get all recent events (for the notification feed) */
  getRecentEvents(limit = 50): AgentEvent[] {
    const all = [...this.events.values()]
      .map((s) => s.event)
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
    return all.slice(0, limit);
  }

  /** Submit a response for an event */
  setEventResponse(eventId: string, response: EventResponse): boolean {
    const stored = this.events.get(eventId);
    if (!stored) return false;
    stored.response = response;
    return true;
  }

  /** Get the response for an event (used by daemon polling) */
  getEventResponse(eventId: string): EventResponse | undefined {
    return this.events.get(eventId)?.response;
  }

  // ─── Agent Status ────────────────────────────────────────

  updateAgentStatus(
    agentKey: string,
    status: Omit<StoredAgentStatus, 'lastHeartbeat'>,
  ): void {
    this.agents.set(agentKey, {
      ...status,
      lastHeartbeat: Date.now(),
    });
  }

  getAgentStatuses(): AgentStatus[] {
    const result: AgentStatus[] = [];
    const now = Date.now();

    for (const [, agent] of this.agents) {
      const isAlive = now - agent.lastHeartbeat < this.HEARTBEAT_TTL_MS;
      result.push({
        source: agent.source,
        status: isAlive ? agent.status : 'disconnected',
        summary: isAlive ? agent.summary : 'No heartbeat',
        progress: agent.progress,
        lastActivity: agent.lastActivity,
        pendingEvents: agent.pendingEvents,
      });
    }

    return result;
  }

  // ─── Push Subscriptions ──────────────────────────────────

  addPushSubscription(userId: string, subscription: PushSubscriptionJSON): void {
    this.pushSubscriptions.set(userId, subscription);
  }

  getPushSubscription(userId: string): PushSubscriptionJSON | undefined {
    return this.pushSubscriptions.get(userId);
  }

  getAllPushSubscriptions(): PushSubscriptionJSON[] {
    return [...this.pushSubscriptions.values()];
  }

  removePushSubscription(userId: string): void {
    this.pushSubscriptions.delete(userId);
  }

  // ─── Pairing Codes ──────────────────────────────────────

  createPairingCode(userId: string): string {
    // Generate 6-digit code
    const code = Math.random().toString(36).substring(2, 8).toUpperCase();
    this.pairingCodes.set(code, {
      userId,
      expiresAt: Date.now() + 10 * 60 * 1000, // 10 minutes
    });
    return code;
  }

  validatePairingCode(code: string): string | null {
    const entry = this.pairingCodes.get(code);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.pairingCodes.delete(code);
      return null;
    }
    this.pairingCodes.delete(code);
    return entry.userId;
  }

  // ─── Cleanup ─────────────────────────────────────────────

  private cleanup(): void {
    const now = Date.now();

    // Remove expired events
    for (const [id, stored] of this.events) {
      if (now - stored.createdAt > this.EVENT_TTL_MS) {
        this.events.delete(id);
      }
    }

    // Remove expired pairing codes
    for (const [code, entry] of this.pairingCodes) {
      if (now > entry.expiresAt) {
        this.pairingCodes.delete(code);
      }
    }
  }
}
