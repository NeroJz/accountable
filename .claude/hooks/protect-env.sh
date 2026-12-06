#!/bin/bash
# PreToolUse hook: block any edit to a .env file, by file tool or by shell command.
input=$(cat)
path=$(echo "$input" | jq -r '.tool_input.file_path // .tool_input.notebook_path // empty')
command=$(echo "$input" | jq -r '.tool_input.command // empty')
if [ "$(basename "$path")" = ".env" ] || echo "$command" | grep -Eq '(^|[^[:alnum:]_.-])\.env($|[^[:alnum:]_.-])'; then
  echo "Blocked: .env holds secrets and must not be edited by the agent. Ask the user to change it." >&2
  exit 2
fi
