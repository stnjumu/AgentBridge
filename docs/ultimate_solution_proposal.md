# AgentBridge 终极解决方案设计提案 (Ultimate Solution Proposal)

本提案旨在将 AgentBridge 从一个基于规则软约束的 MVP 玩具，升级为一款**高安全性、零配置门槛、具备硬拦截能力和企业级工程化设计**的生产力工具。

---

## 1. 核心痛点与演进目标

| 维度 | MVP 阶段现状 | 终极解决方案目标 |
| :--- | :--- | :--- |
| **拦截级别** | **软约束 (Soft Guideline)**<br/>依赖 AI 遵循 `.cursorrules`/`SKILL.md` 主动调用，上下文压缩或模型幻觉时易被绕过。 | **硬拦截 (Hard Interception)**<br/>在 IDE 磁盘写入与操作系统 Shell 执行层强制拦截，AI 无法绕过。 |
| **安装部署** | **中等门槛**<br/>用户需全局配置 MCP、创建配置文件、手动运行多端服务。 | **零门槛 (Zero-Config)**<br/>提供 VS Code/Cursor 插件市场一键安装，扫码即用，集成后台 Daemon。 |
| **数据安全** | **明文传输**<br/>代码 Diff、命令及上下文明文经过中继服务器，存在企业隐私泄露风险。 | **端到端加密 (E2E Encryption)**<br/>本地加密，中继服务器零知识（Zero-Knowledge），仅做数据通道。 |
| **多端交互** | **纯文本展示**<br/>手机端仅能查看纯文本，无法进行复杂的代码 Diff 比对。 | **富交互 PWA**<br/>内置高亮 Diff 查看器、指令输入终端、历史追溯与审计日志。 |

---

## 2. 核心架构设计

终极解决方案的网络与交互拓扑如下：

```mermaid
graph TB
    subgraph "本地开发环境 (PC)"
        IDE["VS Code / Cursor 插件"]
        ShellHook["Shell Interceptor<br/>(bash/zsh/pwsh)"]
        Daemon["AgentBridge Daemon<br/>(E2E 加密/解密)"]
    end

    subgraph "公网中继 (Relay Server)"
        Server["Relay Server<br/>(仅转发加密数据)"]
    end

    subgraph "移动端 (Mobile Phone)"
        PWA["Mobile PWA 📱<br/>(E2E 加密/解密)"]
    end

    IDE -->|"1. 拦截写文件"| Daemon
    ShellHook -->|"2. 拦截 Shell 执行"| Daemon
    Daemon -->|"3. 传输加密事件 (AES+RSA)"| Server
    Server -->|"4. 转发密文"| PWA
    PWA -->|"5. 提交加密响应"| Server
    Server -->|"6. 转发密文响应"| Daemon
    Daemon -->|"7. 释放锁，允许执行"| IDE
    Daemon -->|"8. 释放锁，允许执行"| ShellHook
```

---

## 3. 关键技术方案调研与对比

### 方案 A：操作系统级 Shell 拦截（Terminal Interceptor）
* **原理**：在用户 Shell 配置文件（`.bashrc` / `.zshrc` / PowerShell Profile）中注入一个拦截器（Pre-exec hook）。
* **进程树识别**：当有命令执行时，拦截器通过 `ps` 或 `wmic` 向上追踪当前进程树的父进程。如果发现父进程是 `Cursor`、`VS Code`、`node`（如 Claude Code CLI）等 AI 执行体，则将命令暂停，通过 HTTP 请求本地 Daemon 发起手机审批；如果是用户手动在终端打字，则直接放行。
* **优点**：**跨 IDE 通用**，不仅支持 Cursor，还能完美支持 Claude Code CLI、Codex 等各种终端 Agent。
* **缺点**：需要修改用户的 Shell 配置，Windows 下 PowerShell 与 Linux/Mac 的 Shell 脚本实现差异较大。

### 方案 B：VS Code / Cursor 插件 API 拦截（Extension Interceptor）
* **原理**：开发标准的 VS Code 插件（发布到 Marketplace），利用 VS Code 提供的事件 API 进行拦截：
  * **文件写入**：使用 `workspace.onWillSaveTextDocument` 拦截文件保存，计算 Diff 并挂起保存操作，等待手机端审批通过后再执行保存。
  * **终端命令**：使用 `tasks.onDidStartTask` 或虚拟终端（Pseudoterminal）拦截 AI 发起的终端命令。
* **优点**：用户体验极佳，安装极其简单（插件市场一键安装），且支持在 IDE 侧栏中直接显示配对 QR 码。
* **缺点**：仅限 VS Code 生态（Cursor 兼容），无法直接拦截像 Claude Code CLI 这类独立终端运行的 Agent。

### 方案 C：Git 级别拦截（Git Diff Hook）
* **原理**：利用 `pre-commit` 钩子或在本地运行一个 Git Watcher。
* **缺点**：属于事后拦截。AI 已经修改了文件，只是在 Commit 或 Push 时拦截。对于误删文件或运行高危命令（如 `rm -rf`）无能为力。

---

## 4. 深度功能规划

### 4.1 端到端加密 (E2E) 安全机制
为了保障企业代码不泄露给任何第三方中继服务器，必须引入**非对称加密 (RSA) + 对称加密 (AES)** 机制：
1. **配对阶段**：手机 PWA 和 PC Daemon 均生成各自的 RSA 密钥对，在配对时通过 QR 码（包含公钥）安全交换公钥。
2. **事件传输**：PC 端 Daemon 随机生成 AES 密钥，用其加密敏感数据（代码 Diff、问题内容）；接着用手机端的 RSA 公钥加密该 AES 密钥。
3. **中继阶段**：中继服务器（Server）仅能看到随机密文，无法解码任何实质内容。
4. **解密阶段**：手机端 PWA 接收到密文后，用自己的私钥解密 AES 密钥，再解密事件内容进行渲染。

### 4.2 手机端 Diff 渲染器
手机上不再只显示粗糙的纯文本，而是采用 Web 端的 **Monaco Diff Editor** 组件（或其轻量替代品）：
- **红绿高亮比对**：左边显示修改前，右边显示修改后。
- **折叠未修改代码**：只展示发生变更的代码行上下三行，方便手机窄屏快速审核。

---

## 5. 落地路线图规划 (Roadmap)

### Phase 1: 安全与核心拦截层建设
1. **开发 shell 拦截脚本**：编写跨平台的 Shell 挂钩，在 `pre-exec` 阶段识别 AI 进程并拦截。
2. **安全层重构**：实现客户端（Daemon）与手机端（PWA）的端到端加解密（基于 Web Crypto API）。
3. **本地数据库化**：Server 引入 SQLite，支持配对信息持久化与审批历史记录审计。

### Phase 2: VS Code 插件化与零配置体验
1. **开发 VS Code / Cursor 插件**：
   - 侧边栏：显示配对 QR 码、当前连接状态、Agent 状态列表。
   - 文件拦截：注册 `onWillSave` 拦截器。
2. **上架插件市场**：支持一键安装。

### Phase 3: 移动端体验升维
1. **PWA Diff 浏览器**：支持红绿代码 Diff 渲染与 Markdown 富文本。
2. **反向终端（Reverse Shell）**：允许用户在手机端向电脑发送特定的运维/清理指令。

---

## 6. 决策研讨：方案选型推荐

为了让本系统同时具备“极高的安全性”与“极低的门槛”，我们推荐**方案 A + 方案 B 的双重结合模式**：

1. **对于普通 VS Code/Cursor 用户（90% 的场景）**：
   * 仅需从 Marketplace 安装 `AgentBridge` 插件。插件会自动在 IDE 内部实现对写文件、保存、任务运行的无感拦截，扫码即可配对。
2. **对于终端 CLI 工具（如 Claude Code）用户**：
   * 可通过插件的设置面板或命令行一键运行 `agentbridge hook-shell`，自动在 Shell 中注册进程树拦截脚本。
