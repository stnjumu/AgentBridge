/**
 * AgentBridge Server — Web Push Notification Service
 */

import webPush from 'web-push';
import type { AgentEvent } from '@agentbridge/core';
import { EventType } from '@agentbridge/core';
import type { Store } from './store.js';

export class PushService {
  private initialized = false;

  constructor(private store: Store) {}

  /** Initialize VAPID keys for Web Push */
  init(vapidPublicKey: string, vapidPrivateKey: string, contactEmail: string): void {
    webPush.setVapidDetails(
      `mailto:${contactEmail}`,
      vapidPublicKey,
      vapidPrivateKey,
    );
    this.initialized = true;
  }

  /** Send push notification for an event to all subscribed devices */
  async notifyAll(event: AgentEvent): Promise<void> {
    if (!this.initialized) {
      console.warn('[Push] Not initialized, skipping notification');
      return;
    }

    const subscriptions = this.store.getAllPushSubscriptions();
    if (subscriptions.length === 0) {
      console.warn('[Push] No subscriptions registered');
      return;
    }

    const notification = this.formatNotification(event);

    const results = await Promise.allSettled(
      subscriptions.map((sub) =>
        webPush.sendNotification(
          sub as webPush.PushSubscription,
          JSON.stringify(notification),
        ),
      ),
    );

    const failed = results.filter((r) => r.status === 'rejected');
    if (failed.length > 0) {
      console.warn(`[Push] ${failed.length}/${results.length} notifications failed`);
    }
  }

  private formatNotification(event: AgentEvent): PushNotificationPayload {
    const agentName = event.source.name;

    switch (event.type) {
      case EventType.APPROVAL_REQUEST: {
        const payload = event.payload as { question: string };
        return {
          title: `🔔 ${agentName} needs approval`,
          body: payload.question,
          tag: event.id,
          data: { eventId: event.id, type: event.type },
          actions: [
            { action: 'approve', title: '✅ Approve' },
            { action: 'deny', title: '❌ Deny' },
          ],
        };
      }
      case EventType.NOTIFICATION: {
        const payload = event.payload as { title: string; body: string; level: string };
        const icon = { info: 'ℹ️', warning: '⚠️', error: '❌', success: '✅' }[payload.level] ?? 'ℹ️';
        return {
          title: `${icon} ${agentName}: ${payload.title}`,
          body: payload.body,
          tag: event.id,
          data: { eventId: event.id, type: event.type },
        };
      }
      case EventType.INPUT_REQUEST: {
        const payload = event.payload as { prompt: string };
        return {
          title: `💬 ${agentName} needs input`,
          body: payload.prompt,
          tag: event.id,
          data: { eventId: event.id, type: event.type },
        };
      }
      case EventType.STATUS_UPDATE: {
        const payload = event.payload as { status: string; summary: string };
        return {
          title: `📊 ${agentName}: ${payload.status}`,
          body: payload.summary,
          tag: event.id,
          data: { eventId: event.id, type: event.type },
        };
      }
      default:
        return {
          title: `AgentBridge: ${agentName}`,
          body: 'New event',
          tag: event.id,
          data: { eventId: event.id, type: event.type },
        };
    }
  }
}

interface PushNotificationPayload {
  title: string;
  body: string;
  tag: string;
  data: Record<string, unknown>;
  actions?: Array<{ action: string; title: string }>;
}
