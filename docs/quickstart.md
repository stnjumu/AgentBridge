# AgentBridge 快速开始

## 前提条件

- Node.js ≥ 20
- pnpm ≥ 9（`npm install -g pnpm`）
- Cursor IDE 或 Antigravity IDE

## 1. 安装

```bash
git clone https://github.com/stnjumu/AgentBridge.git
cd AgentBridge
pnpm install
pnpm build
```

## 2. 生成 VAPID 推送密钥

Web Push 通知需要 VAPID 密钥：

```bash
npx web-push generate-vapid-keys
```

记下输出的 Public Key 和 Private Key。

## 3. 启动 Server

```bash
# 设置环境变量
export VAPID_PUBLIC_KEY="你的公钥"
export VAPID_PRIVATE_KEY="你的私钥"
export VAPID_EMAIL="your-email@company.com"
export PORT=3100

# 启动
pnpm dev:server
```

Server 启动后会显示一个 **Pairing Code**（配对码），用于手机端配对。

## 4. 配置 Cursor IDE

### 4.1 添加 MCP Server

在你的项目中创建 `.cursor/mcp.json`（或编辑全局 `~/.cursor/mcp.json`）：

```json
{
  "mcpServers": {
    "agentbridge": {
      "command": "npx",
      "args": ["tsx", "/path/to/AgentBridge/packages/daemon/src/index.ts"],
      "env": {
        "AGENTBRIDGE_SERVER_URL": "http://your-server:3100"
      }
    }
  }
}
```

### 4.2 添加 .cursorrules

将 `packages/adapters/cursor/cursorrules-template.md` 的内容复制到你项目根目录的 `.cursorrules` 文件中（或追加到已有规则后面）。

这会引导 Cursor Agent 在关键决策点调用 AgentBridge 工具。

## 5. 手机端配置

### 5.1 打开 PWA

在手机浏览器访问你的 AgentBridge Server 公网域名。

### 5.2 安装到主屏幕

- **Android**：Chrome 菜单 → 添加到主屏幕
- **iOS**：Safari 分享按钮 → 添加到主屏幕

> **注意**：iOS 上需要添加到主屏幕后才能收到 Web Push 通知。

### 5.3 配对

1. 输入 Server 的公网地址
2. 输入 Server 启动时显示的 Pairing Code
3. 点击配对
4. 允许通知权限

## 6. 验证

在 Cursor 中让 Agent 执行一个任务。当 Agent 调用 `agentbridge_request_approval` 时：

1. 手机收到推送通知
2. 点击通知打开 PWA
3. 查看审批详情
4. 点击 Approve / Deny
5. Agent 收到响应继续执行

## Daemon CLI 命令

```bash
# 查看配置
npx tsx packages/daemon/src/index.ts config

# 设置 Server URL
npx tsx packages/daemon/src/index.ts config set serverUrl https://your-server.com

# 检查 Server 连接
npx tsx packages/daemon/src/index.ts health

# 设备配对
npx tsx packages/daemon/src/index.ts pair YOUR_CODE
```

## 常见问题

### Q: Agent 不调用 AgentBridge 工具？

确认 `.cursorrules` 已正确配置。Agent 需要看到规则才会主动使用。

### Q: 收不到推送通知？

1. 检查 VAPID 密钥是否正确设置
2. 确认手机已允许通知权限
3. iOS 必须将 PWA 添加到主屏幕

### Q: 内网 Linux 连不上 Server？

确认内网域名可达。在 Linux 上测试：
```bash
curl https://internal-domain.company.com/api/health
```
