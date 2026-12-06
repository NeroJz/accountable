#!/bin/bash
# Stop hook: run npm run check:quick and send any failure back to Claude.
# Blocks at most once: when Claude is already continuing because of this hook, let it stop.
if [ "$(jq -r '.stop_hook_active')" = "true" ]; then
  exit 0
fi
cd "$CLAUDE_PROJECT_DIR" || exit 0
if ! output=$(npm run check:quick 2>&1); then
  echo "npm run check:quick failed. Fix the cause, without weakening any rule:" >&2
  echo "$output" | tail -n 80 >&2
  exit 2
fi
