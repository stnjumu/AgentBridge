# AgentBridge 系统架构

## 核心定位

**内网穿透 + 多端互联**，架构上可扩展支持多种 Agent。

- 🏢 公司内网 Linux 服务器上的 Agent → 手机端审批/通知
- 📱 多端互联：PC (办公机) ↔ 内网 Linux ↔ 手机
- 👥 多用户互联与审批（含权限控制，先做单人，架构预留多人）
- 🔌 适配器模式，方便接入新 Agent 工具

---

## 网络拓扑

### 实际网络环境

```mermaid
graph TB
    subgraph "公司内网"
        Linux["Linux 服务器<br/>(运行 Agent 工具)"]
        Bastion["跳板机<br/>(Bastion Host)"]
        OfficPC["办公 PC<br/>(kinit 后可 SSH)"]
        InternalDNS["内网域名<br/>agent-bridge.internal.company.com"]
    end
    
    subgraph "公网"
        PublicDNS["公网域名<br/>agent-bridge.company.com"]
        Phone["手机 📱"]
    end
    
    OfficPC -->|"1. kinit (Kerberos)"| Bastion
    Bastion -->|"2. SSH"| Linux
    Linux -->|"❌ 不能直连公网"| PublicDNS
    Linux -.->|"✅ 可达内网域名"| InternalDNS
    OfficPC -.->|"✅ 可达内网域名"| InternalDNS
    Phone -->|"✅ 可达公网域名"| PublicDNS
    
    style Linux fill:#f96,stroke:#333
    style Phone fill:#6cf,stroke:#333
```

### 双域名统一服务架构

> **核心洞察**：公司内网域名和公网域名指向同一个 TCE k8s Pod，**不需要 SSH 隧道**。

```mermaid
graph TB
    subgraph "公司内网"
        Linux["Linux Agent<br/>(Cursor/Antigravity)"]
        OfficPC["办公 PC Agent<br/>(Cursor/Antigravity)"]
    end
    
    subgraph "TCE k8s Pod"
        Server["AgentBridge Server"]
        EP_Internal["内网 HTTP 端点<br/>https://internal.company.com/api"]
        EP_Public["公网 HTTP 端点<br/>https://public.company.com/api"]
        Store["In-Memory Store"]
        PushSvc["Web Push 服务"]
    end
    
    subgraph "外部网络"
        Phone["手机 PWA 📱"]
    end
    
    Linux -->|"内网 HTTP"| EP_Internal
    OfficPC -->|"内网 HTTP"| EP_Internal
    EP_Internal --> Server
    EP_Public --> Server
    Server --> Store
    Server --> PushSvc
    PushSvc -->|"Web Push"| Phone
    Phone -->|"公网 HTTP"| EP_Public
    
    style Server fill:#4a9,stroke:#333,color:#fff
```

---

## 分层架构

```
┌────────────────────────────────────────────────────────────────┐
│  Layer 5: Mobile PWA                                          │
│  React + Vite + Web Push + Service Worker                     │
│  - 审批卡片 (approve/deny/reply)                              │
│  - 状态监控仪表盘                                             │
│  - 远程指令输入                                               │
├────────────────────────────────────────────────────────────────┤
│  Layer 4: AgentBridge Server (TCE k8s)                       │
│  Node.js HTTP Server (纯 Node, 无 Express)                    │
│  - 双域名 HTTP API (内网+公网)                                │
│  - JWT 认证 + QR 码配对                                       │
│  - Web Push 推送 (VAPID)                                      │
│  - 内存存储 (MVP) → Redis/SQLite (生产)                       │
│  - 用户/权限管理 (预留多用户)                                 │
├────────────────────────────────────────────────────────────────┤
│  Layer 3: Transport                                           │
│  HTTP 短轮询 over 内网/公网域名 (HTTPS)                       │
│  无 WebSocket 长连接，适合 k8s ingress                        │
├────────────────────────────────────────────────────────────────┤
│  Layer 2: AgentBridge Daemon (本地 CLI)                       │
│  Node.js CLI + MCP Server (stdio)                             │
│  - HTTP 客户端 (连 Server)                                    │
│  - 短轮询等待响应 (waitForResponse)                           │
│  - 配置管理 (~/.agentbridge/config.json)                      │
├────────────────────────────────────────────────────────────────┤
│  Layer 1: Agent Adapters (适配器)                             │
│  插件式架构，每个 Agent 一个适配器                             │
│  - Cursor: MCP Tool + .cursorrules 引导                       │
│  - Antigravity: MCP Tool + Skill 引导                         │
│  - Claude Code: Hook 系统 (未来)                              │
│  - Trae: 源码集成 (未来)                                      │
└────────────────────────────────────────────────────────────────┘
```

---

## 通信协议

### 数据流

```mermaid
sequenceDiagram
    participant Agent as Cursor Agent
    participant MCP as MCP Server (Daemon)
    participant Server as AgentBridge Server
    participant Push as Web Push
    participant PWA as 手机 PWA

    Agent->>MCP: 调用 agentbridge_request_approval()
    MCP->>Server: POST /api/events (HTTP)
    Server->>Push: 发送推送通知
    Push->>PWA: Web Push Notification
    PWA->>PWA: 用户点击通知打开 App
    PWA->>Server: GET /api/events/pending
    Server-->>PWA: 返回待审批事件
    PWA->>Server: POST /api/events/:id/respond
    
    loop 短轮询 (每 2 秒)
        MCP->>Server: GET /api/poll/:eventId
        Server-->>MCP: { ready: false }
    end
    
    MCP->>Server: GET /api/poll/:eventId
    Server-->>MCP: { ready: true, response: {...} }
    MCP-->>Agent: 返回审批结果
```

### 事件模型

所有 Agent 交互被统一为 `AgentEvent` 类型：

| 字段 | 类型 | 说明 |
|:---|:---|:---|
| `id` | string (UUID) | 唯一事件 ID |
| `timestamp` | string (ISO 8601) | 创建时间 |
| `source` | AgentSource | 来源 Agent 信息 |
| `type` | EventType | 事件类型 |
| `payload` | EventPayload | 事件具体内容 |
| `requiresResponse` | boolean | 是否需要用户回复 |
| `timeoutMs` | number | 超时时间 (ms) |

事件类型：

| EventType | 用途 | 需要回复？ |
|:---|:---|:---|
| `approval_request` | 请求用户审批 | ✅ |
| `notification` | 通知用户 | ❌ |
| `input_request` | 等待用户输入 | ✅ |
| `status_update` | 状态报告 | ❌ |

---

## 技术选型

| 组件 | 技术 | 备注 |
|:---|:---|:---|
| **Daemon** | TypeScript + Node.js | CLI 工具，npx 运行 |
| **MCP Server** | `@modelcontextprotocol/sdk` | 官方 SDK, stdio 传输 |
| **Server** | TypeScript + Node.js | 纯 HTTP, 无 Express |
| **传输层** | HTTP 短轮询 | 无 WebSocket 长连接 |
| **推送** | Web Push API + `web-push` | VAPID 密钥 |
| **Mobile** | React 19 + Vite PWA | Service Worker |
| **存储** | In-Memory (MVP) | 可升级 Redis |
| **认证** | JWT + QR 码配对 | 30 天有效期 |
| **Monorepo** | pnpm workspaces | 5 个包 |

---

## Cursor 适配策略

> **重要**：Cursor 的审批机制是客户端控制的，MCP Server 无法拦截审批对话框。

采用 **HOTL (Human-on-the-Loop)** 模式：Agent 通过 `.cursorrules` 引导，在关键决策点主动调用 AgentBridge MCP Tool，而非依赖 Cursor 自身审批。

### MCP Tools

| Tool | 用途 | 阻塞？ |
|:---|:---|:---|
| `agentbridge_notify` | 发送通知到手机 | ❌ |
| `agentbridge_request_approval` | 请求审批，阻塞等待回复 | ✅ |
| `agentbridge_wait_for_input` | 等待用户文本/选择输入 | ✅ |
| `agentbridge_report_status` | 报告状态到仪表盘 | ❌ |

---

## 项目结构

```
AgentBridge/
├── packages/
│   ├── core/           # 核心类型 + 协议定义
│   ├── daemon/         # 本地 CLI + MCP Server
│   ├── server/         # HTTP 中继服务器
│   ├── mobile/         # React PWA 移动客户端
│   └── adapters/
│       └── cursor/     # Cursor IDE 适配器
├── docs/               # 文档
├── scripts/            # 工具脚本
├── package.json        # pnpm workspace root
└── tsconfig.base.json  # 共享 TS 配置
```
