# 实现 Antigravity 适配器

为 AgentBridge 增加对 Antigravity IDE 的原生支持，通过提供专用的 Skill (技能模块) 引导 Antigravity Agent 在执行任务时主动与用户的手机进行交互（发送审批、状态报告、通知和文本输入）。

## User Review Required

> [!IMPORTANT]
> 1. **Skill 文件注入**：本方案除了在 Monorepo 中新增 `@agentbridge/adapter-antigravity` 包外，还需要将 [SKILL.md](file:///C:/Users/小剑/.gemini/config/skills/agentbridge/SKILL.md) 实际注入到您本地的 Antigravity 系统配置路径 `C:\Users\小剑\.gemini\config\skills\agentbridge\` 中。
> 2. **MCP 注册**：由于 Antigravity 与 Cursor 使用相同的 MCP Server，我们需要让当前对话中的 Antigravity 客户端也能够访问 `agentbridge` 的工具有限集。

## Proposed Changes

### Antigravity Adapter Package

创建新的适配器 Package，结构上与 Cursor 适配器保持一致，用于导出推荐的 Skill 规则和包配置。

#### [NEW] [package.json](file:///c:/project/AgentBridge/packages/adapters/antigravity/package.json)
- 定义 `@agentbridge/adapter-antigravity` 包的 metadata 与 workspace 依赖。

#### [NEW] [index.ts](file:///c:/project/AgentBridge/packages/adapters/antigravity/src/index.ts)
- 导出推荐的 Antigravity MCP 注册配置，以及 Skill 定义的原始文本。

#### [NEW] [SKILL.md](file:///c:/project/AgentBridge/packages/adapters/antigravity/skills/agentbridge/SKILL.md)
- 编写专用于 Antigravity 的技能声明文件，使用 YAML 声明名称与描述，使用 Markdown 编写规则。

---

### Local Antigravity IDE Integration

将 Skill 实际应用于当前开发环境，完成闭环测试。

#### [NEW] [SKILL.md](file:///C:/Users/小剑/.gemini/config/skills/agentbridge/SKILL.md)
- 将 Monorepo 中编写好的 Skill 复制到本地 IDE 的配置文件夹中，使当前对话的 Agent 获得 AgentBridge 的感知能力。

---

## Verification Plan

### Manual Verification
1. **编译验证**：运行 `pnpm build`，确保新包 `@agentbridge/adapter-antigravity` 成功加入 Monorepo 的构建链中且能通过 TypeScript 编译。
2. **Skill 注册验证**：在当前 Antigravity 会话中，向 AI 询问“你当前有哪些可用技能 (skills)”，确认 `agentbridge` 技能已被正确识别。
3. **真实调用测试**：让本窗口的 Antigravity AI 执行一个测试任务，如 *“使用你的 `agentbridge_notify` 技能给我手机发一条通知说：Antigravity 技能接入成功！”*，确认手机端能否顺利接收。
