# Antigravity IDE/CLI 适配指南

> **状态**：Phase 2 — 尚未实现

## 概述

Antigravity (IDE 和 CLI) 支持 MCP Server，适配思路与 Cursor 类似：

1. 注册 AgentBridge Daemon 为 MCP Server
2. 提供 `agentbridge_notify` / `agentbridge_request_approval` / `agentbridge_wait_for_input` / `agentbridge_report_status` 工具
3. 通过 Antigravity Skill 引导 Agent 使用这些工具

## 计划配置方式

### Antigravity IDE

通过 MCP Server 配置（具体路径待确认 Antigravity 的 MCP 配置方式）。

### Antigravity CLI

通过 MCP 配置或命令行参数集成。

## Skill 引导

Antigravity 使用 Skill 系统来引导 Agent 行为（类似 Cursor 的 `.cursorrules`）。需要创建一个 AgentBridge Skill：

```
skills/agentbridge/
├── SKILL.md          # Skill 描述和使用规则
└── examples/         # 使用示例
```

## 与 Cursor 适配器的差异

| 方面 | Cursor | Antigravity |
|:---|:---|:---|
| Agent 引导 | `.cursorrules` | Skill 系统 |
| MCP 配置 | `.cursor/mcp.json` | 待确认 |
| 审批机制 | 客户端控制 (无法拦截) | 待调研 |

## 下一步

1. 调研 Antigravity MCP Server 注册方式
2. 调研 Antigravity 审批机制是否可拦截
3. 创建 AgentBridge Skill
4. 测试完整流程
