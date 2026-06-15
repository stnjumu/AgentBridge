# AgentBridge 项目交接文档

> 最后更新：2026-06-16  
> 上一次对话 ID：`5680ac01-7ed5-46d2-bb38-f46ca7f963eb`

## 项目当前状态

**Phase 1 MVP 已完成**，代码可编译运行，API 端到端测试通过。

### 已完成

- [x] pnpm monorepo 项目结构（5 个包）
- [x] `@agentbridge/core` — 统一事件类型 + HTTP 协议定义
- [x] `@agentbridge/daemon` — CLI + MCP Server（4 个 tool）
- [x] `@agentbridge/server` — 纯 Node.js HTTP 中继 + JWT + Web Push
- [x] `@agentbridge/mobile` — React PWA（28 个文件，深色玻璃态设计）
- [x] `@agentbridge/adapter-cursor` — MCP 配置模板 + .cursorrules 模板
- [x] 完整文档（docs/ 下 8 个文件）
- [x] 跨平台兼容（Win/Mac）
- [x] Dockerfile（k8s 部署就绪）

### 尚未完成

- [ ] **VAPID 密钥生成**：需运行 `npx web-push generate-vapid-keys` 并配置到 Server 环境变量
- [ ] **TCE 部署**：Dockerfile 已就绪，但尚未实际部署
- [ ] **Cursor 端实际测试**：MCP Server 代码已写好，但尚未在 Cursor 中实际注册测试
- [ ] **git push 到远端**：代码已 commit 但未 push 到 GitHub
- [ ] Phase 2 所有内容（详见 `docs/roadmap.md`）

## 关键设计决策（背景信息）

以下决策在对话过程中与用户讨论确认，后续 agent 应遵循：

### 1. 网络架构：双域名统一服务（无 SSH 隧道）

**用户环境**：
- 内网 Linux 服务器**不能直连公网**
- 需要 kinit（Kerberos 认证）→ 跳板机 → SSH 到 Linux
- 公司有公网域名和内网域名，均可指向同一 TCE k8s Pod

**决策**：Server 部署到 TCE k8s，通过内网域名服务内网 Agent，通过公网域名服务手机 PWA。**不需要 SSH 隧道**。

### 2. 传输层：HTTP 短轮询（无 WebSocket）

**原因**：用户明确表示不想要长连接，k8s 环境可能有 ingress 超时限制。

**实现**：Daemon 通过 `GET /api/poll/:eventId` 每 2 秒轮询 Server，等待用户审批响应。

### 3. Cursor 适配：HOTL 模式（非审批拦截）

**发现**：Cursor 的审批机制是客户端控制的，MCP Server 无法拦截审批对话框。

**方案**：Agent 通过 `.cursorrules` 引导，在关键决策点**主动调用** AgentBridge MCP Tool（`requestApproval`），而非拦截 Cursor 自身的审批。

### 4. 优先级

用户确认的优先级：
- **P0**：Cursor（每天大量使用），Antigravity（少量使用）
- **P1**：Codex, Trae CLI
- **P2**：其他 Agent 工具

### 5. 其他确认项

| 决策点 | 用户选择 |
|:---|:---|
| 技术栈 | TypeScript monorepo |
| 移动端 | PWA（非 Native） |
| 安全 | MVP 阶段不需要 E2E 加密，TLS + JWT 即可 |
| 通知 | Web Push（先做 APP 推送） |
| 用户模式 | 先做单人，设计上容易扩展为多人 |
| 部署平台 | TCE (类 k8s)，SCM 编译，支持 Node.js/Docker |
| SSL | 大概率有，没有的话用户自己申请 |
| 开源 | 不重要 |

## 仓库结构

```
AgentBridge/
├── packages/
│   ├── core/              # 类型 + 协议 (4 src files)
│   ├── daemon/            # CLI + MCP Server (4 src files)
│   ├── server/            # HTTP 中继 (4 src files + Dockerfile)
│   ├── mobile/            # React PWA (28 files)
│   └── adapters/cursor/   # 模板 (3 files)
├── docs/                  # 文档 (8 files)
├── scripts/               # 工具脚本
├── package.json           # pnpm workspace root
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── .gitignore
├── LICENSE (MIT)
└── README.md
```

## 构建与运行

```bash
# 安装依赖
pnpm install

# 构建所有包
pnpm build
# 或分别构建
pnpm --filter @agentbridge/core build
pnpm --filter @agentbridge/daemon build
pnpm --filter @agentbridge/server build
pnpm --filter @agentbridge/mobile build

# 启动 Server（开发模式）
pnpm dev:server

# 启动 Mobile PWA（开发模式）
pnpm dev:mobile
```

## 下一步建议

1. `git push origin master` 推送到 GitHub
2. 在 Cursor 中注册 MCP Server 并测试完整流程
3. 生成 VAPID 密钥并部署 Server 到 TCE
4. 根据 `docs/roadmap.md` 推进 Phase 2
