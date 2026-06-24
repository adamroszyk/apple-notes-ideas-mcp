# Apple Notes Ideas MCP

MCP server that connects **Apple Notes** to **Cursor** (and any MCP client) with a structured **ideas workspace**, **orchestrator plans** (`NextSteps.md`), and **agent loops** (manual + scheduled).

Runs 100% locally on macOS. No API keys. No cloud.

📖 **[Install & use guide (GitHub Pages)](https://adamroszyk.github.io/apple-notes-ideas-mcp/)** — step-by-step with screenshots and diagrams.

🌱 **Seed a fresh project:** `npm run seed -- ~/Projects/my-new-project` — see **[seed/SEED.md](seed/SEED.md)** (single file).

## What you get

```
Apple Notes/                          ← root folder
├── My Startup Idea/                  ← one subfolder per idea
│   ├── NextSteps.md/                 ← each note = its own subfolder
│   │   └── NextSteps.md              ← orchestrator plan (AI-generated)
│   ├── Research/
│   │   └── Research
│   └── Loops/
│       └── weekly-validation/
│           ├── Loop Definition.md/
│           │   └── Loop Definition.md
│           └── Loop Run 2025-06-24/
│               └── Loop Run 2025-06-24
```

### Agent roles (built into MCP instructions)

| Agent | Responsibility |
|-------|----------------|
| **Orchestrator** | Reads `NextSteps.md`, asks clarifying questions, refines the plan until the path forward is clear, updates notes as you answer |
| **Loop designer** | Creates loops under `Loops/`, runs them manually or registers scheduled automation |

---

## Requirements

- **macOS** 13+ (Apple Notes + Automation)
- **Node.js** 18+
- **Apple Notes** with iCloud or “On My Mac” account
- **Cursor** (or any MCP client)

---

## Quick start (macOS app — easiest)

For end users distributing the `.app`:

```bash
npm run build:macos-app
cp -R "build/Apple Notes Ideas.app" /Applications/
open "/Applications/Apple Notes Ideas.app"
```

The app walks you through setup with native dialogs:

1. Notes Automation permission  
2. Auto-configure `~/.cursor/mcp.json`  
3. Create the **Apple Notes** workspace folder  
4. Save a first-session Cursor prompt  

Full details: **[SETUP.md](SETUP.md)**

---

## Install in Cursor

### Option A — Setup wizard (no manual JSON)

```bash
npx apple-notes-ideas-mcp setup          # terminal
npx apple-notes-ideas-mcp setup --gui    # native macOS dialogs
```

### Option B — From npm (manual)

Add to **`~/.cursor/mcp.json`** (global) or **`.cursor/mcp.json`** (project):

```json
{
  "mcpServers": {
    "apple-notes-ideas": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "apple-notes-ideas-mcp"]
    }
  }
}
```

### Option C — Local development (this repo)

```bash
git clone https://github.com/adamroszyk/apple-notes-ideas-mcp.git
cd apple-notes-ideas-mcp
npm install
npm run build
```

```json
{
  "mcpServers": {
    "apple-notes-ideas": {
      "type": "stdio",
      "command": "node",
      "args": ["/absolute/path/to/apple-notes-ideas-mcp/dist/index.js"]
    }
  }
}
```

Restart Cursor → **Settings → MCP** → enable **apple-notes-ideas**.

On first tool use, macOS asks for **Automation** permission: allow **Cursor** to control **Notes**.

---

## Cursor prompt — first session

See **[PROMPTS.md](PROMPTS.md)** for copy-paste prompts (orchestrator, loop agent, quick start).

Copy this into a new Cursor chat after enabling the MCP:

```
You have the Apple Notes Ideas MCP connected.

1. Call get_workspace_info and explain the folder structure to me.
2. Call setup_root_folder to create the "Apple Notes" root.
3. Ask me what idea I want to capture, then create_idea with that name.
4. Call generate_next_steps with a vision sketch based on our conversation.
5. Read NextSteps.md back to me and ask every open clarifying question one at a time.
6. Update the plan as I answer until status can move from Draft to Ready.
7. When I say "create a loop", use create_loop and explain manual vs scheduled runs.
```

---

## Cursor prompt — orchestrator agent

```
You are the orchestrator agent for my Apple Notes ideas workspace.

Rules:
- Always read NextSteps.md via get_note before proposing work.
- Never skip clarifying questions in the plan.
- Update generate_next_steps or update_note after each answer I give.
- Create additional notes (create_note) for specs, research, or task logs.
- Tell me when the plan is Ready and break the next concrete task down.
```

---

## Cursor prompt — loop agent

```
You are the loop designer/runner agent for my Apple Notes ideas.

Rules:
- Use list_loops to see existing loops for an idea.
- create_loop with clear purpose, cadence, steps, and success criteria.
- run_loop after each manual iteration with findings and next_actions.
- schedule_loop when I want automatic runs; explain Shortcuts/launchd setup from README.
- Sync findings back to NextSteps.md open questions when assumptions change.
```

---

## MCP tools

| Tool | Description |
|------|-------------|
| `get_workspace_info` | Structure, agent roles, recommended workflow |
| `setup_root_folder` | Create **Apple Notes** root folder |
| `list_ideas` | List idea subfolders |
| `get_idea_structure` | Tree for one idea |
| `create_idea` | New idea folder |
| `create_note` | Subfolder + note (one subfolder per note) |
| `get_note` | Read note as Markdown |
| `update_note` | Replace/append body |
| `search_notes` | Keyword search under root |
| `generate_next_steps` | AI orchestrator plan with open questions |
| `list_loops` | Loops under an idea |
| `create_loop` | Loop definition note |
| `run_loop` | Manual loop run log |
| `schedule_loop` | Register automatic loop + instructions |
| `list_scheduled_loops` | Session registry of scheduled loops |

---

## Automatic loop runs

True scheduling needs a local trigger outside Cursor.

### Quick manual auto-run (launchd / cron)

```bash
# Run one scheduled loop without starting the MCP server
APPLE_NOTES_AUTO_LOOP_ONLY=1 \
APPLE_NOTES_AUTO_LOOP="My Idea|weekly-validation" \
node /path/to/apple-notes-ideas-mcp/dist/index.js
```

Example **launchd** plist (daily 9:00):

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>com.you.apple-notes-loop</string>
  <key>ProgramArguments</key>
  <array>
    <string>/usr/local/bin/node</string>
    <string>/path/to/apple-notes-ideas-mcp/dist/index.js</string>
  </array>
  <key>EnvironmentVariables</key>
  <dict>
    <key>APPLE_NOTES_AUTO_LOOP_ONLY</key><string>1</string>
    <key>APPLE_NOTES_AUTO_LOOP</key><string>My Idea|weekly-validation</string>
  </dict>
  <key>StartCalendarInterval</key>
  <dict>
    <key>Hour</key><integer>9</integer>
    <key>Minute</key><integer>0</integer>
  </dict>
</dict>
</plist>
```

Grant **Automation → Notes** to `/usr/local/bin/node` or `osascript` when prompted.

---

## Publish to GitHub

```bash
git init
git add .
git commit -m "Initial release: Apple Notes Ideas MCP for Cursor"
gh repo create apple-notes-ideas-mcp --public --source=. --push
npm login
npm publish --access public
```

Update `package.json` `repository.url` with your GitHub username.

### Enable GitHub Pages

1. Push to GitHub (repo name: `apple-notes-ideas-mcp`)
2. **Settings → Pages → Build and deployment → GitHub Actions** (workflow included)
3. Site URL: `https://adamroszyk.github.io/apple-notes-ideas-mcp/`

The docs site lives in `/docs` with install steps, Cursor usage, generated screenshots, and workflow diagrams.

---

## Limitations

- **macOS only** — Apple Notes is not available elsewhere
- Note bodies use Apple’s HTML subset — complex formatting may not round-trip perfectly
- Attachments are not exported in v1
- Uses JXA via `osascript` — stable but slower on very large libraries
- `schedule_loop` registry is in-memory for the MCP process; external scheduler required for unattended runs

---

## License

MIT — see [LICENSE](LICENSE).

## Contributing

Issues and PRs welcome. Please test on macOS with Notes.app before submitting.
