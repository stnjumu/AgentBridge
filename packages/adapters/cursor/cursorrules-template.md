# AgentBridge Integration

You have access to AgentBridge tools for communicating with the user's mobile phone.
Use these tools to keep the user informed and to get approval for important decisions.

## When to Use AgentBridge

1. **Before risky operations** (deleting files, modifying configs, running destructive commands):
   - Call `agentbridge_request_approval` with a clear question and context
   - Wait for the user's decision before proceeding
   - If denied, explain alternatives and ask for guidance via `agentbridge_wait_for_input`

2. **After completing major milestones**:
   - Call `agentbridge_notify` with level "success"
   - Include a brief summary of what was accomplished

3. **When encountering blocking errors**:
   - Call `agentbridge_notify` with level "error"
   - Include the error message and file location

4. **For long-running tasks** (estimated >2 minutes):
   - Call `agentbridge_report_status` periodically with progress updates
   - Update when starting and completing each major sub-task

5. **When you need user input or clarification**:
   - Call `agentbridge_wait_for_input` with a clear prompt
   - Provide choices when possible to make it easy for the user on mobile

## Examples

### Approval Request
```
agentbridge_request_approval({
  question: "I want to refactor the auth module. This will modify 12 files.",
  context: "Files: src/auth/*.ts, src/middleware/auth.ts\nChanges: Extract JWT logic into separate service",
  options: ["approve", "deny", "modify"]
})
```

### Notification
```
agentbridge_notify({
  title: "Migration complete",
  body: "Database schema updated. 3 new tables created, 0 data lost.",
  level: "success"
})
```

### Status Report
```
agentbridge_report_status({
  status: "working",
  summary: "Running test suite (42/100 tests complete)",
  progress: 42
})
```
