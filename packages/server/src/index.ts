/**
 * AgentBridge Server — HTTP Server & API Routes
 *
 * Pure Node.js HTTP server (no Express dependency for minimal footprint).
 * Handles all REST API routes for daemon↔server and mobile↔server communication.
 */

import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { VERSION, now } from '@agentbridge/core';
import type {
  AgentEvent,
  EventResponse,
  PushSubscriptionJSON,
} from '@agentbridge/core';
import { Store } from './store.js';
import { AuthService } from './auth.js';
import { PushService } from './push.js';

const store = new Store();
const auth = new AuthService();
const pushService = new PushService(store);

// ─── Configuration ───────────────────────────────────────────

const PORT = parseInt(process.env.PORT ?? '3100', 10);
const HOST = process.env.HOST ?? '0.0.0.0';
const VAPID_PUBLIC_KEY = process.env.VAPID_PUBLIC_KEY ?? '';
const VAPID_PRIVATE_KEY = process.env.VAPID_PRIVATE_KEY ?? '';
const VAPID_EMAIL = process.env.VAPID_EMAIL ?? 'admin@agentbridge.dev';

// Initialize push service if VAPID keys are provided
if (VAPID_PUBLIC_KEY && VAPID_PRIVATE_KEY) {
  pushService.init(VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_EMAIL);
  console.log('[Server] Web Push initialized');
} else {
  console.warn('[Server] VAPID keys not set — push notifications disabled');
  console.warn('[Server] Run: npx web-push generate-vapid-keys');
}

// Generate a default pairing code for MVP
const defaultUserId = 'user-1';
const pairingCode = store.createPairingCode(defaultUserId);
console.log(`[Server] Pairing code: ${pairingCode}`);

// ─── Helpers ─────────────────────────────────────────────────

function parseBody(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => chunks.push(chunk));
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf-8');
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch (err) {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res: ServerResponse, status: number, data: unknown): void {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  });
  res.end(JSON.stringify(data));
}

function send404(res: ServerResponse): void {
  sendJson(res, 404, { error: 'Not found' });
}

function send401(res: ServerResponse): void {
  sendJson(res, 401, { error: 'Unauthorized' });
}

/** Parse URL path and extract route params */
function matchRoute(
  url: string,
  pattern: string,
): Record<string, string> | null {
  const urlParts = url.split('/').filter(Boolean);
  const patParts = pattern.split('/').filter(Boolean);

  if (urlParts.length !== patParts.length) return null;

  const params: Record<string, string> = {};
  for (let i = 0; i < patParts.length; i++) {
    if (patParts[i].startsWith(':')) {
      params[patParts[i].slice(1)] = urlParts[i];
    } else if (patParts[i] !== urlParts[i]) {
      return null;
    }
  }
  return params;
}

// ─── Request Handler ─────────────────────────────────────────

async function handleRequest(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  const method = req.method?.toUpperCase() ?? 'GET';
  const url = (req.url ?? '/').split('?')[0];

  // CORS preflight
  if (method === 'OPTIONS') {
    sendJson(res, 204, null);
    return;
  }

  try {
    // ── Health ──
    if (method === 'GET' && url === '/api/health') {
      sendJson(res, 200, { status: 'ok', version: VERSION, timestamp: now() });
      return;
    }

    // ── VAPID Public Key (for mobile PWA to subscribe) ──
    if (method === 'GET' && url === '/api/push/vapid-key') {
      sendJson(res, 200, { publicKey: VAPID_PUBLIC_KEY });
      return;
    }

    // ── Pairing Code (for display / QR generation) ──
    if (method === 'GET' && url === '/api/auth/pairing-code') {
      const newCode = store.createPairingCode(defaultUserId);
      sendJson(res, 200, { pairingCode: newCode });
      return;
    }

    // ── Pair Device ──
    if (method === 'POST' && url === '/api/auth/pair') {
      const body = (await parseBody(req)) as {
        pairingCode: string;
        deviceName: string;
        deviceType: 'mobile' | 'daemon';
      };

      const userId = store.validatePairingCode(body.pairingCode);
      if (!userId) {
        sendJson(res, 400, { success: false, error: 'Invalid or expired pairing code' });
        return;
      }

      const token = auth.generateToken({
        userId,
        deviceType: body.deviceType,
        deviceName: body.deviceName,
      });

      sendJson(res, 200, { success: true, token, userId });
      return;
    }

    // ── Submit Event (daemon → server) ──
    if (method === 'POST' && url === '/api/events') {
      const body = (await parseBody(req)) as { event: AgentEvent };
      const event = body.event;

      if (!event?.id || !event?.type) {
        sendJson(res, 400, { success: false, error: 'Invalid event' });
        return;
      }

      store.addEvent(event);
      console.log(`[Event] ${event.type}: ${event.id} from ${event.source.name}`);

      // Send push notification
      pushService.notifyAll(event).catch((err) => {
        console.error('[Push] Error:', err);
      });

      sendJson(res, 200, { success: true, eventId: event.id });
      return;
    }

    // ── Get Pending Events (mobile ← server) ──
    if (method === 'GET' && url === '/api/events/pending') {
      const events = store.getPendingEvents();
      sendJson(res, 200, { events });
      return;
    }

    // ── Get Recent Events ──
    if (method === 'GET' && url === '/api/events/recent') {
      const events = store.getRecentEvents();
      sendJson(res, 200, { events });
      return;
    }

    // ── Submit Response (mobile → server) ──
    const respondParams = matchRoute(url, '/api/events/:id/respond');
    if (method === 'POST' && respondParams) {
      const body = (await parseBody(req)) as any;
      const eventId = respondParams.id;
      // Support both { response: EventResponse } (official protocol)
      // and flat EventResponse (current PWA and Service Worker client implementations)
      const response = body.response || body;

      const success = store.setEventResponse(eventId, response);
      if (!success) {
        sendJson(res, 404, { success: false, error: 'Event not found' });
        return;
      }

      console.log(`[Response] Event ${eventId}: ${response.decision ?? response.input ?? 'ok'}`);
      sendJson(res, 200, { success: true });
      return;
    }

    // ── Poll for Response (daemon polls) ──
    const pollParams = matchRoute(url, '/api/poll/:eventId');
    if (method === 'GET' && pollParams) {
      const eventId = pollParams.eventId;
      const response = store.getEventResponse(eventId);

      sendJson(res, 200, {
        ready: !!response,
        response: response ?? undefined,
      });
      return;
    }

    // ── Agent Heartbeat ──
    if (method === 'POST' && url === '/api/agents/heartbeat') {
      const body = (await parseBody(req)) as {
        source: AgentEvent['source'];
        status: string;
        summary: string;
        progress?: number;
      };

      const agentKey = `${body.source.type}:${body.source.name}`;
      store.updateAgentStatus(agentKey, {
        source: body.source,
        status: body.status as 'working' | 'idle' | 'blocked' | 'error',
        summary: body.summary,
        progress: body.progress,
        lastActivity: now(),
        pendingEvents: 0,
      });

      sendJson(res, 200, { success: true });
      return;
    }

    // ── Agent Statuses ──
    if (method === 'GET' && url === '/api/agents/status') {
      const agents = store.getAgentStatuses();
      sendJson(res, 200, { agents });
      return;
    }

    // ── Push Subscribe ──
    if (method === 'POST' && url === '/api/push/subscribe') {
      const body = (await parseBody(req)) as {
        subscription: PushSubscriptionJSON;
      };

      store.addPushSubscription(defaultUserId, body.subscription);
      console.log('[Push] New subscription registered');
      sendJson(res, 200, { success: true });
      return;
    }

    // ── Push Unsubscribe ──
    if (method === 'POST' && url === '/api/push/unsubscribe') {
      store.removePushSubscription(defaultUserId);
      sendJson(res, 200, { success: true });
      return;
    }

    // ── Fallback ──
    send404(res);
  } catch (err) {
    console.error('[Server] Error:', err);
    sendJson(res, 500, { error: 'Internal server error' });
  }
}

// ─── Start Server ────────────────────────────────────────────

const server = createServer(handleRequest);

server.listen(PORT, HOST, () => {
  console.log(`
╔══════════════════════════════════════════════╗
║          🌉 AgentBridge Server v${VERSION}          ║
╠══════════════════════════════════════════════╣
║  HTTP:  http://${HOST}:${PORT}                  ║
║  Pair:  ${pairingCode}                              ║
╚══════════════════════════════════════════════╝
  `);
});
