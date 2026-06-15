---
name: agentbridge
description: |
  **HUMAN-IN-THE-LOOP APPROVAL & NOTIFICATIONS**:
  Use this skill to notify the user's phone, request approvals, and wait for user inputs via AgentBridge.
  Use it before running dangerous commands, deleting files, making big code changes, or when needing clarification.
metadata:
  version: v1
  publisher: google
---

# AgentBridge Integration

You have access to AgentBridge tools for communicating with the user's mobile phone.
Use these tools to keep the user informed and to get approval for important decisions.

## When to Use AgentBridge

1. **Before risky operations** (deleting files, modifying configs, running destructive commands):
   - Call `agentbridge_request_approval` with a clear question and context.
   - Wait for the user's decision before proceeding.
   - If denied, explain alternatives and ask for guidance.

2. **After completing major tasks**:
   - Call `agentbridge_notify` with level "success" to inform the user.

3. **When encountering errors**:
   - Call `agentbridge_notify` with level "error" to alert the user.

4. **For long-running tasks** (>2 minutes):
   - Call `agentbridge_report_status` periodically with progress updates.

5. **When you need clarification**:
   - Call `agentbridge_wait_for_input` instead of guessing.

## Example Usage

- Before deleting files: `agentbridge_request_approval({ question: "Delete 5 test fixtures?", context: "files: test/a.ts, test/b.ts..." })`
- Task complete: `agentbridge_notify({ title: "Build complete", body: "All 42 tests passing", level: "success" })`
- Error: `agentbridge_notify({ title: "Build failed", body: "TypeScript error in auth.ts:42", level: "error" })`
