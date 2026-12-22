# Using the toolkit in T3 Code

T3 Code provides tools of its own, so nothing here needs installing. Prefer them over the scripts when both exist.

| Category | Tools |
|---|---|
| Agent orchestration | `orchestrator_capabilities`, `delegate_task`, `t3_thread_wait` |
| Thread management | `t3_thread_launch`, `t3_thread_read`, `t3_thread_search`, `t3_thread_organize` |
| Worktree management | `t3_worktree_list`, `t3_worktree_status`, `t3_worktree_handoff` |
| Pull requests | `pull_request_create`, `pull_request_read`, `pull_request_review`, `pull_request_merge`, `pull_request_update` |
| CI diagnostics | `ci_logs`, `ci_rerun` |
| Event-driven monitoring | `watch_pull_request`, `unwatch_pull_request` |
| Issue tracking | `link_issue`, `link_pull_request` |
| MCP management | `t3_mcp_servers_read`, `t3_mcp_server_update` |
| Interactive presentation | `html_preview`, `html_render` |

- T3 may not load native role files. Pick the model and effort in the delegate call.
- T3 can run with permissions bypassed. Deny rules still block there, allow rules do nothing.
- Use one `watch_pull_request` while a merge waits. Don't poll.
- For durable work with retries, approvals or webhooks, use the `t3-workflows` skill where that runtime is installed.
