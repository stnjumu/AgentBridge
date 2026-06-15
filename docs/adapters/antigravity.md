# Antigravity IDE/CLI 适配指南

> **状态**：Phase 2 — ✅ 已完成 MVP 实现与端到端验证

## 概述

Antigravity IDE 适配层由本地的 MCP 协议中继与全局技能（Skill）体系共同组成。其核心思想是：利用 Skill 声明文件在认知层约束 AI，在关键决策点主动调用 `agentbridge` 工具包，并通过短轮询的阻塞机制等待手机端的审批结果。

## 审批流程图

```mermaid
graph TD
    A["Antigravity Agent 执行任务"] --> B{"是否触发高风险操作?"}
    B -- 否 --> C["正常执行并完成"]
    B -- 是 --> D["调用 agentbridge_request_approval"]
    D --> E["Daemon MCP Server 发起 POST /api/events"]
    E --> F["Relay Server 保存事件并推送通知"]
    F --> G["Daemon 启动短轮询 (每2秒)"]
    G --> H{"用户在手机 PWA 点击 Approve?"}
    H -- 否 --> I["保持挂起或超时中断"]
    H -- 是 --> J["PWA 提交响应 POST /api/events/:id/respond"]
    J --> K["Server 状态更新为 approved"]
    K --> L["Daemon 轮询到结果"]
    L --> M["MCP Tool 返回 approved 结果"]
    M --> N["Antigravity Agent 继续执行高危操作"]
```

## 详细时序图

```mermaid
sequenceDiagram
    autonumber
    participant Agent as Antigravity Agent
    participant Daemon as Daemon MCP Server
    participant Server as AgentBridge Server
    participant PWA as Mobile PWA

    Note over Agent: 触发高风险操作 (如删除/写敏感文件)
    Agent->>Daemon: 调用 agentbridge_request_approval(question, context)
    activate Daemon
    Daemon->>Server: POST /api/events (提交审批事件)
    Note over Server: 保存事件并推送
    
    loop 短轮询 (每 2 秒一次)
        Daemon->>Server: GET /api/poll/:eventId
        Server-->>Daemon: { ready: false }
    end

    Note over PWA: 用户在手机端点击 Approve
    PWA->>Server: POST /api/events/:id/respond
    Note over Server: 状态更新为已处理
    
    Daemon->>Server: GET /api/poll/:eventId
    Server-->>Daemon: { ready: true, response: { decision: approved } }
    Daemon-->>Agent: 返回 approved
    deactivate Daemon
    
    Note over Agent: 继续执行任务
```

## 配置与集成方式

### 1. 技能 (Skill) 的配置
为了让 Antigravity AI 意识到审批工具的存在并学会使用它，我们需要在本地的 Skill 目录下注册 `agentbridge` 技能：

* **本地 Skill 目录**：`C:\Users\小剑\.gemini\config\skills\agentbridge\`
* **配置文件**：`SKILL.md`
* **技能内容**：参见 [SKILL.md](file:///c:/project/AgentBridge/packages/adapters/antigravity/skills/agentbridge/SKILL.md)。

Skill 中声明了高危操作（如删除文件、修改底层配置、大批量代码重构等）的拦截规则，确保 AI 会在动手前自动寻求授权。

### 2. MCP Server 的注册
Antigravity IDE 能够加载和注册本地 stdio 传输的 MCP 服务。
* 将 `@agentbridge/daemon` 作为 stdio MCP 服务注册到 IDE 的配置文件中。
* 环境变量中需要提供 `AGENTBRIDGE_SERVER_URL`（例如本机的中继服务器地址 `http://localhost:3100`）。
* 可用的 MCP 工具集：
  * `agentbridge_notify`：发送普通消息/警告。
  * `agentbridge_request_approval`：发起阻塞式审批（最常用）。
  * `agentbridge_wait_for_input`：要求用户在手机端输入文本。
  * `agentbridge_report_status`：报告长时间运行的任务进度。

---

## 适配器代码结构

适配器代码保存在 monorepo 的 [@agentbridge/adapter-antigravity](file:///c:/project/AgentBridge/packages/adapters/antigravity/package.json) 中：
- `skills/agentbridge/SKILL.md`：Skill 定义模板。
- `src/index.ts`：导出默认的 MCP 环境变量和技能文件读取方法。
