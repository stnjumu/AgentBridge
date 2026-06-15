# AgentBridge REST API 参考

Base URL: `https://your-server.com`

所有请求/响应均为 JSON 格式。认证通过 `Authorization: Bearer <token>` 头。

---

## 健康检查

### `GET /api/health`

无需认证。

**Response** `200`:
```json
{
  "status": "ok",
  "version": "0.1.0",
  "timestamp": "2026-06-15T16:45:12.044Z"
}
```

---

## 认证与配对

### `GET /api/auth/pairing-code`

生成新的配对码。

**Response** `200`:
```json
{
  "pairingCode": "A3F2K9"
}
```

### `POST /api/auth/pair`

使用配对码完成设备配对，获取 JWT Token。

**Request**:
```json
{
  "pairingCode": "A3F2K9",
  "deviceName": "my-phone",
  "deviceType": "mobile"  // "mobile" | "daemon"
}
```

**Response** `200`:
```json
{
  "success": true,
  "token": "eyJhbG...",
  "userId": "user-1"
}
```

**Response** `400`:
```json
{
  "success": false,
  "error": "Invalid or expired pairing code"
}
```

---

## 事件 (Daemon → Server)

### `POST /api/events`

Daemon 提交新事件。

**Request**:
```json
{
  "event": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "timestamp": "2026-06-15T16:45:00Z",
    "source": {
      "type": "cursor",
      "name": "my-agent",
      "project": "AgentBridge",
      "hostname": "dev-machine"
    },
    "type": "approval_request",
    "payload": {
      "question": "Delete 5 test fixtures?",
      "context": "files: test/a.ts, test/b.ts, ...",
      "options": ["approve", "deny", "modify"]
    },
    "requiresResponse": true,
    "timeoutMs": 300000
  }
}
```

**Response** `200`:
```json
{
  "success": true,
  "eventId": "550e8400-e29b-41d4-a716-446655440000"
}
```

### 事件类型详解

#### `approval_request`
```json
{
  "question": "string — 审批问题",
  "context": "string — 上下文 (diff, 计划等)",
  "options": ["approve", "deny", "modify"]
}
```

#### `notification`
```json
{
  "title": "string — 通知标题",
  "body": "string — 通知内容",
  "level": "info | warning | error | success"
}
```

#### `input_request`
```json
{
  "prompt": "string — 输入提示",
  "type": "text | choice",
  "choices": ["选项A", "选项B"]
}
```

#### `status_update`
```json
{
  "status": "working | idle | blocked | error",
  "summary": "string — 当前状态摘要",
  "progress": 42
}
```

---

## 事件查询 (Mobile ← Server)

### `GET /api/events/pending`

获取所有待响应事件。

**Response** `200`:
```json
{
  "events": [
    { "id": "...", "type": "approval_request", "..." : "..." }
  ]
}
```

### `GET /api/events/recent`

获取最近的所有事件（含已响应的），最多 50 条。

**Response** `200`:
```json
{
  "events": [ ... ]
}
```

---

## 响应 (Mobile → Server)

### `POST /api/events/:id/respond`

提交用户对事件的响应。

**Request**:
```json
{
  "response": {
    "eventId": "550e8400-...",
    "timestamp": "2026-06-15T16:46:00Z",
    "decision": "approve",
    "input": "Go ahead, looks good!"
  }
}
```

**Response** `200`:
```json
{
  "success": true
}
```

---

## 轮询 (Daemon 轮询响应)

### `GET /api/poll/:eventId`

Daemon 轮询某个事件是否已获得用户响应。

**Response** `200` (未响应):
```json
{
  "ready": false
}
```

**Response** `200` (已响应):
```json
{
  "ready": true,
  "response": {
    "eventId": "550e8400-...",
    "timestamp": "2026-06-15T16:46:00Z",
    "decision": "approve",
    "input": "Go ahead!"
  }
}
```

---

## Agent 状态

### `POST /api/agents/heartbeat`

Daemon 发送心跳/状态更新。

**Request**:
```json
{
  "source": { "type": "cursor", "name": "my-agent" },
  "status": "working",
  "summary": "Running tests (42/100)",
  "progress": 42
}
```

### `GET /api/agents/status`

获取所有已连接 Agent 的状态。

**Response** `200`:
```json
{
  "agents": [
    {
      "source": { "type": "cursor", "name": "my-agent" },
      "status": "working",
      "summary": "Running tests",
      "progress": 42,
      "lastActivity": "2026-06-15T16:45:00Z",
      "pendingEvents": 1
    }
  ]
}
```

---

## 推送通知

### `GET /api/push/vapid-key`

获取 VAPID 公钥（PWA 端订阅推送时需要）。

**Response** `200`:
```json
{
  "publicKey": "BNb..."
}
```

### `POST /api/push/subscribe`

注册 Web Push 订阅。

**Request**:
```json
{
  "subscription": {
    "endpoint": "https://fcm.googleapis.com/...",
    "keys": {
      "p256dh": "...",
      "auth": "..."
    }
  }
}
```

### `POST /api/push/unsubscribe`

取消推送订阅。
