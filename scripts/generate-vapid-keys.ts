#!/usr/bin/env npx tsx
/**
 * Generate VAPID keys for Web Push notifications.
 *
 * Usage: npx tsx scripts/generate-vapid-keys.ts
 *
 * Output the keys as environment variables you can set on the server.
 */

import webPush from 'web-push';

const vapidKeys = webPush.generateVAPIDKeys();

console.log('VAPID Keys Generated:\n');
console.log(`VAPID_PUBLIC_KEY=${vapidKeys.publicKey}`);
console.log(`VAPID_PRIVATE_KEY=${vapidKeys.privateKey}`);
console.log('\nSet these as environment variables on your AgentBridge Server.');
console.log('The public key is also needed by the mobile PWA for push subscription.');
