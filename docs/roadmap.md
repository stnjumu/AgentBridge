# AgentBridge 产品路线图

## Phase 1: MVP ✅ (已完成)

**目标**：Cursor Agent 通过 MCP Tool 发送通知/审批到手机 PWA

### 交付物

| 模块 | 状态 | 说明 |
|:---|:---|:---|
| `packages/core` | ✅ | 统一事件模型 + HTTP 协议定义 |
| `packages/daemon` | ✅ | CLI + MCP Server (4 tools) |
| `packages/server` | ✅ | HTTP 中继 + JWT + Web Push |
| `packages/mobile` | ✅ | React PWA (审批 + 状态 + 推送) |
| `packages/adapters/cursor` | ✅ | MCP 配置 + .cursorrules 模板 |
| `docs/` | ✅ | 完整文档 |

### 关键技术决策

- HTTP 短轮询（无 WebSocket 长连接）
- HOTL 模式（Agent 主动调用 tool，非拦截审批）
- In-Memory Store（MVP 阶段）
- 纯 Node.js HTTP（无 Express 依赖）

---

## Phase 2: 增强 (计划中)

**目标**：多 Agent 支持 + 多用户 + 数据持久化

### 计划内容

- [ ] **Antigravity 适配器**
  - MCP Server 注册
  - Skill 引导模板
  
- [ ] **多用户支持**
  - 用户注册/登录
  - 基于角色的权限控制 (RBAC)
  - 用户间审批委托
  
- [ ] **数据持久化**
  - Redis 存储（替代内存）
  - 审批历史 + 审计日志
  - 事件检索和过滤
  
- [ ] **PWA 增强**
  - 手机端 Diff 查看器
  - Markdown 渲染
  - 审批历史页面
  - 离线缓存

---

## Phase 3: 生态扩展

**目标**：支持更多 Agent 工具 + 自动化

### 计划内容

- [ ] **Claude Code Hook 适配器**
  - 利用 Claude Code 的原生 Hook 系统
  - PreToolUse / PostToolUse 事件映射
  
- [ ] **Trae CLI 适配器**
  - 字节 Trae CLI 集成方案调研
  
- [ ] **Codex 适配器**
  - OpenAI Codex CLI 集成
  
- [ ] **自动审批规则引擎**
  - 基于规则的自动审批（低风险操作跳过审批）
  - 白名单/黑名单文件模式匹配
  - 审批策略配置

- [ ] **多副本部署**
  - Redis 共享状态
  - Server 无状态化
  - 水平扩展支持
