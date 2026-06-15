# 🌉 AgentBridge

**Multi-device agent bridging platform** — Connect your AI coding agents (Cursor, Antigravity, Claude Code, etc.) to your phone for remote notifications and approvals.

## The Problem

You're using AI coding agents on your PC or a remote Linux server, but you can't always be at your desk. When the agent needs your approval or hits an error, you want to know immediately — and respond from your phone.

## The Solution

AgentBridge acts as a bridge between your agent tools and your mobile device:

```
Cursor/Antigravity Agent → MCP Tool → AgentBridge Daemon → HTTP → Server → Web Push → Phone 📱
                                                                                         ↓
Cursor/Antigravity Agent ← MCP Tool ← AgentBridge Daemon ← HTTP ← Server ← Approve ← Phone 📱
```

### Key Features

- 📱 **Mobile PWA** — Approve/deny agent actions from your phone
- 🔔 **Push Notifications** — Get alerted when agents need your attention
- 🏢 **Internal Network Support** — Works with corporate dual-domain setups (internal + public)
- 🔌 **MCP Standard** — Integrates with any agent that supports MCP servers
- 🎯 **Agent-Agnostic** — Extensible adapter architecture for any agent tool

## Quick Start

### 1. Start the Server

```bash
# Clone and install
git clone https://github.com/stnjumu/AgentBridge.git
cd AgentBridge
pnpm install

# Generate VAPID keys for push notifications
npx web-push generate-vapid-keys

# Set environment variables
export VAPID_PUBLIC_KEY="your-public-key"
export VAPID_PRIVATE_KEY="your-private-key"
export VAPID_EMAIL="your-email@company.com"

# Start the server
pnpm dev:server
```

### 2. Connect Cursor IDE

Add to your `.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "agentbridge": {
      "command": "npx",
      "args": ["tsx", "path/to/AgentBridge/packages/daemon/src/index.ts"],
      "env": {
        "AGENTBRIDGE_SERVER_URL": "http://your-server:3100"
      }
    }
  }
}
```

Copy the `.cursorrules` template from `packages/adapters/cursor/cursorrules-template.md` to your project.

### 3. Open the Mobile PWA

Visit `https://your-server-public-domain/` on your phone and add to Home Screen.

## Architecture

```
┌─────────────────────────┐    ┌──────────────────────────┐
│  Internal Network       │    │  Public Network          │
│                         │    │                          │
│  Linux Server           │    │  Phone (PWA) 📱          │
│  └── Cursor Agent       │    │  └── Approve / Deny      │
│      └── MCP → Daemon ──┼──→ │                          │
│                         │    │                          │
│  Office PC              │    │                          │
│  └── Cursor Agent       │    │                          │
│      └── MCP → Daemon ──┼──→ │                          │
│                         │    │                          │
│   ┌──────────────────┐  │    │                          │
│   │ AgentBridge      │  │    │                          │
│   │ Server (k8s)     │◄─┼────┤                          │
│   │ Internal Domain  │  │    │  Public Domain           │
│   └──────────────────┘  │    └──────────────────────────┘
└─────────────────────────┘
```

## Packages

| Package | Description |
|---------|-------------|
| `@agentbridge/core` | Shared types and protocol definitions |
| `@agentbridge/daemon` | Local daemon with MCP Server |
| `@agentbridge/server` | HTTP relay server |
| `@agentbridge/mobile` | PWA mobile client |
| `@agentbridge/adapter-cursor` | Cursor IDE integration templates |

## License

MIT
