# Setup guide

Apple Notes Ideas includes a **guided setup** so users can connect Cursor and Apple Notes without editing JSON by hand.

## Three ways to run setup

| Method | Command / action | Best for |
|--------|------------------|----------|
| **macOS app** | Double-click `Apple Notes Ideas.app` | End users, distribution |
| **GUI wizard** | `apple-notes-ideas-mcp setup --gui` | macOS, native dialogs |
| **Terminal** | `apple-notes-ideas-mcp setup` | Developers, CI |

---

## macOS app (recommended for distribution)

### Build the app

```bash
npm install
npm run build:macos-app
```

Output: `build/Apple Notes Ideas.app`

### Install for users

1. Copy `Apple Notes Ideas.app` to `/Applications`
2. Double-click the app
3. Follow the on-screen steps:
   - Welcome
   - Apple Notes Automation permission
   - Cursor MCP auto-configuration
   - Create **Apple Notes** root folder
   - Optional first idea
   - Open Cursor + paste prompt

The app writes:

| File | Purpose |
|------|---------|
| `~/.cursor/mcp.json` | Cursor MCP entry `apple-notes-ideas` |
| `~/Library/Application Support/Apple Notes Ideas/setup.json` | Setup progress |
| `~/Library/Application Support/Apple Notes Ideas/first-session-prompt.txt` | Cursor chat prompt |

### MCP launcher path (app install)

When setup runs from the app, Cursor is configured to use:

```
/Applications/Apple Notes Ideas.app/Contents/MacOS/mcp-server
```

This wrapper finds Node.js and starts the bundled MCP server — no manual paths.

---

## Setup steps (what the wizard does)

1. **Check Node.js 18+** — required unless using app launcher with system Node
2. **Check Cursor** — warns if `~/.cursor` missing
3. **Apple Notes permission** — creates root folder; triggers Automation prompt
4. **Configure Cursor MCP** — merges into `~/.cursor/mcp.json`
5. **Create root folder** — `Apple Notes` in iCloud Notes
6. **First idea (optional)** — creates first project subfolder
7. **Save prompt** — first-session Cursor prompt for orchestrator workflow

---

## After setup

1. **Restart Cursor**
2. **Settings → MCP** → enable **apple-notes-ideas**
3. Open `first-session-prompt.txt` or see [PROMPTS.md](PROMPTS.md)
4. In Cursor chat, ask: *"Call get_setup_status"* to verify

---

## Re-run setup

```bash
apple-notes-ideas-mcp setup --force
apple-notes-ideas-mcp setup --gui --force
```

Or open the macOS app again → **Run Setup Again**.

---

## Troubleshooting

### "Automation permission denied"

System Settings → Privacy & Security → Automation → enable **Notes** for:

- **Cursor**, or
- **Apple Notes Ideas**, or
- **Terminal** (if running CLI setup)

Then re-run setup.

### MCP server not listed in Cursor

- Confirm `~/.cursor/mcp.json` contains `apple-notes-ideas`
- Restart Cursor completely
- Check MCP logs in Cursor Settings

### Node.js not found (app)

Install Node 18+ from [nodejs.org](https://nodejs.org) or `brew install node`, then re-open the app.

---

## For developers (npm / repo)

```bash
npm run setup          # terminal wizard
npm run setup:gui      # native dialogs
```

Manual MCP entry (without app):

```json
{
  "mcpServers": {
    "apple-notes-ideas": {
      "type": "stdio",
      "command": "node",
      "args": ["/path/to/apple-notes-ideas-mcp/dist/index.js"]
    }
  }
}
```
