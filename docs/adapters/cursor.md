# Cursor IDE 适配指南

## 概述

AgentBridge 通过 MCP (Model Context Protocol) Server 与 Cursor IDE 集成。由于 Cursor 的审批机制是客户端控制的，我们采用 **HOTL (Human-on-the-Loop)** 模式：通过 `.cursorrules` 引导 Agent 在关键决策点主动调用 AgentBridge 工具。

## 配置步骤

### 1. 添加 MCP Server

在项目目录创建 `.cursor/mcp.json`：

```json
{
  "mcpServers": {
    "agentbridge": {
      "command": "npx",
      "args": ["tsx", "/absolute/path/to/AgentBridge/packages/daemon/src/index.ts"],
      "env": {
        "AGENTBRIDGE_SERVER_URL": "https://your-internal-domain.company.com"
      }
    }
  }
}
```

> **路径说明**：
> - **Mac**: `"args": ["tsx", "/Users/you/AgentBridge/packages/daemon/src/index.ts"]`
> - **Windows**: `"args": ["tsx", "C:/Users/you/AgentBridge/packages/daemon/src/index.ts"]`
>
> 全局配置文件位置：
> - **Mac**: `~/.cursor/mcp.json`
> - **Windows**: `%USERPROFILE%\.cursor\mcp.json`

或编辑全局配置使所有项目生效。

### 2. 添加 .cursorrules

将以下内容添加到项目根目录的 `.cursorrules` 文件：

```
# AgentBridge Integration

You have access to AgentBridge tools for communicating with the user's mobile phone.
Use these tools to keep the user informed and to get approval for important decisions.

## Rules

1. **Before risky operations** (deleting files, modifying configs, running destructive commands):
   - Call `agentbridge_request_approval` and wait for the user's response
   - If denied, explain alternatives and ask for guidance

2. **After completing major tasks**:
   - Call `agentbridge_notify` with level "success" to inform the user

3. **When encountering errors**:
   - Call `agentbridge_notify` with level "error" to alert the user

4. **For long-running tasks** (>2 minutes):
   - Call `agentbridge_report_status` periodically with progress updates

5. **When you need clarification**:
   - Call `agentbridge_wait_for_input` instead of guessing
```

完整模板见 [`packages/adapters/cursor/cursorrules-template.md`](../../packages/adapters/cursor/cursorrules-template.md)。

### 3. 验证

在 Cursor 中打开一个项目，进入 Agent 模式，输入：

> 请调用 agentbridge_notify 发一条测试通知

如果手机收到通知，说明配置成功。

## 可用工具

| Tool | 参数 | 用途 |
|:---|:---|:---|
| `agentbridge_notify` | `title`, `body`, `level` | 发送通知 |
| `agentbridge_request_approval` | `question`, `context`, `options`, `timeoutMinutes` | 请求审批 (阻塞) |
| `agentbridge_wait_for_input` | `prompt`, `type`, `choices`, `timeoutMinutes` | 等待输入 (阻塞) |
| `agentbridge_report_status` | `status`, `summary`, `progress` | 报告状态 |

## 注意事项

- Agent 是否调用工具取决于 `.cursorrules` 的引导效果。规则越清晰，Agent 越会遵循。
- `requestApproval` 和 `waitForInput` 是阻塞调用，Agent 会暂停直到用户响应或超时。
- 默认超时时间为 5 分钟，可通过 `timeoutMinutes` 参数调整。
