## Apple Notes Ideas MCP v1.0.0

Connect **Apple Notes** to **Cursor** with a structured ideas workspace, orchestrator plans (`NextSteps.md`), and agent loops — 100% local on macOS.

### Install

**Easiest — macOS app**

1. Download `Apple-Notes-Ideas-v1.0.0-macos.zip` from this release
2. Unzip → drag **Apple Notes Ideas.app** to Applications
3. Open the app and follow the setup wizard
4. Restart Cursor → Settings → MCP → enable **apple-notes-ideas**

**Developers**

```bash
git clone https://github.com/YOUR_USERNAME/apple-notes-ideas-mcp.git
cd apple-notes-ideas-mcp && npm install && npm run setup -- --gui
```

Or: `npx apple-notes-ideas-mcp setup --gui` (after npm publish)

### Requirements

- macOS 13+
- Node.js 18+
- Apple Notes + Cursor

### Docs

https://YOUR_USERNAME.github.io/apple-notes-ideas-mcp/

### What's included

- 14 MCP tools (ideas, notes, NextSteps, loops)
- Guided setup (CLI + native dialogs + .app)
- Project seed for fresh repos (`npm run seed`)
- GitHub Pages install guide

### License

MIT
