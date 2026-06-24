#!/usr/bin/env bash
set -euo pipefail

REPO_NAME="${1:-apple-notes-ideas-mcp}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

cd "$ROOT"

if ! command -v gh >/dev/null 2>&1; then
  echo "Install GitHub CLI: brew install gh"
  exit 1
fi

if ! gh auth status >/dev/null 2>&1; then
  echo "Not logged in. Run: gh auth login"
  exit 1
fi

USER="$(gh api user -q .login)"
echo "Publishing as: $USER"
echo "Repo: $USER/$REPO_NAME"

if gh repo view "$USER/$REPO_NAME" >/dev/null 2>&1; then
  echo "Repository exists — pushing to origin"
  git remote remove origin 2>/dev/null || true
  git remote add origin "https://github.com/$USER/$REPO_NAME.git"
else
  echo "Creating public repository..."
  gh repo create "$REPO_NAME" \
    --public \
    --description "MCP server for Apple Notes + Cursor — ideas workspace, NextSteps plans, agent loops" \
    --source=. \
    --remote=origin \
    --push
  echo "Pushed to https://github.com/$USER/$REPO_NAME"
  echo "Pages: https://$USER.github.io/$REPO_NAME/ (enable GitHub Actions in Settings → Pages)"
  exit 0
fi

git push -u origin main
echo "Done: https://github.com/$USER/$REPO_NAME"
