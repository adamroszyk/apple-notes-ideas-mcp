# Apple Notes Ideas — Project seed

Everything you need to seed a **fresh local project**, connect Cursor to Apple Notes MCP, and test it.

---

## Quick install

From the **Apple Notes MCP repo**:

```bash
npm run seed -- ~/Projects/my-new-project
```

Custom MCP path:

```bash
npm run seed -- ~/Projects/my-new-project --mcp "/Users/you/Apple Notes MCP"
APPLE_NOTES_MCP_ROOT="/path/to/mcp" npm run seed -- ~/Projects/my-new-project
```

Open the project:

```bash
cd ~/Projects/my-new-project
cursor .
```

1. **Reload Cursor** (or restart)
2. **Settings → MCP** → confirm **apple-notes-ideas** is green
3. Paste the **Smoke test prompt** below into chat

---

## One-time Mac setup (if not done yet)

```bash
cd "/path/to/Apple Notes MCP"
npm install
npm run build
npm run setup -- --gui
```

Or double-click **Apple Notes Ideas.app**. Web guide: https://adamroszyk.github.io/apple-notes-ideas-mcp/

---

## What the seed installer copies

| File | Purpose |
|------|---------|
| `.cursor/mcp.json` | Points Cursor at your local MCP server |
| `.cursor/rules/apple-notes-ideas.mdc` | Agent rules for Notes tools |
| `SEED.md` | This file (prompts, checklist, reference) |

MCP path resolution order: `--mcp` flag → `APPLE_NOTES_MCP_ROOT` env → MCP repo you run `npm run seed` from.

---

## Manual setup (no script)

Create `.cursor/mcp.json` in your project:

```json
{
  "mcpServers": {
    "apple-notes-ideas": {
      "type": "stdio",
      "command": "node",
      "args": ["/absolute/path/to/Apple Notes MCP/dist/index.js"],
      "env": {
        "APPLE_NOTES_IDEAS_ROOT": "/absolute/path/to/Apple Notes MCP"
      }
    }
  }
}
```

Run `npm run build` in the MCP repo first.

---

## Apple Notes workspace layout

```
Apple Notes/                          ← root folder
├── {Idea Name}/                      ← one subfolder per idea
│   ├── NextSteps.md/                 ← orchestrator plan
│   │   └── NextSteps.md
│   ├── {Other Note}/
│   │   └── {Other Note}
│   └── Loops/                        ← loop agent workspace
```

Each note = its own subfolder (subfolder name = note title).

---

## Agent rules (for Cursor)

When working with Notes in a seeded project:

- Call `get_setup_status` first — if incomplete, run `npm run setup -- --gui` in the MCP repo
- Call `get_workspace_info` for new users
- Use MCP tools instead of guessing note content
- Ask clarifying questions before treating `NextSteps.md` as final

| User intent | Tool(s) |
|-------------|---------|
| List projects | `list_ideas` |
| New project | `create_idea` → `generate_next_steps` |
| Read plan | `get_note` (note: `NextSteps.md`) |
| Search | `search_notes` |
| Recent work (future) | `list_recent_notes` with `days: 7` when available |

---

## Test checklist

After seeding and opening in Cursor:

**MCP connection**

- [ ] `.cursor/mcp.json` exists; `args[0]` points to valid `dist/index.js`
- [ ] Settings → MCP → **apple-notes-ideas** is green
- [ ] Chat: `Call get_setup_status` returns JSON without error

**Apple Notes permission**

- [ ] System Settings → Automation → Notes enabled for **Cursor**
- [ ] `setupComplete: true` in `get_setup_status` (or run setup wizard once)

**Smoke test**

- [ ] Paste smoke test prompt below
- [ ] Agent calls `list_ideas` successfully
- [ ] Optional: "Seed Test Idea" created with `NextSteps.md`

**Future: last 7 days**

- [ ] Use recent-notes prompt below when your project is ready

---

## Prompt: Smoke test

Paste into Cursor on a fresh seeded project:

```
This project uses Apple Notes Ideas MCP. Run a smoke test:

1. Call get_setup_status — report whether setup is complete.
2. Call get_workspace_info — one sentence on folder structure.
3. Call list_ideas — show any idea folders under "Apple Notes".
4. If no ideas exist, create_idea named "Seed Test Idea" and generate_next_steps with vision "Testing MCP from a seeded project."
5. Call get_note for idea "Seed Test Idea" and note "NextSteps.md" — summarize the open questions.
6. Confirm all tools succeeded and tell me what to do next.
```

---

## Prompt: First session

```
You have the Apple Notes Ideas MCP connected in this project.

1. Call get_workspace_info and explain the folder structure to me.
2. Call setup_root_folder to ensure the "Apple Notes" root exists.
3. Ask me what idea I want to capture, then create_idea with that name.
4. Call generate_next_steps with a vision sketch based on our conversation.
5. Read NextSteps.md back to me and ask every open clarifying question one at a time.
6. Update the plan as I answer until status can move from Draft to Ready.
7. When I say "create a loop", use create_loop and explain manual vs scheduled runs.
```

---

## Prompt: Recent notes — last 7 days

Use when pulling recent Apple Notes into a project:

> A dedicated `list_recent_notes` tool may be added later. Until then, filter by `modified` dates from `get_idea_structure`.

```
Using Apple Notes Ideas MCP, help me sync recent work into this project:

1. Call get_setup_status and list_ideas.
2. For each idea folder, call get_idea_structure and identify notes modified in the last 7 days.
3. Present a table: idea name | note title | last modified | preview (first 100 chars).
4. Ask which items I want to pull into this codebase as context (specs, NextSteps, research).
5. For selected notes, call get_note and summarize actionable items for this project.

Filter rule: only include notes where modified date is within the last 7 days (today minus 7 days).
```

Adjust `7` to any number of days.

---

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| MCP red / error | Check absolute path in `.cursor/mcp.json`; run `npm run build` in MCP repo |
| Permission denied | `npm run setup -- --gui`; enable Notes in Automation for Cursor |
| Tools not listed | Restart Cursor completely (Cmd+Q) |
| Node not found | Install Node 18+ from nodejs.org or `brew install node` |

---

## Re-seed or update

```bash
npm run seed -- ~/Projects/my-new-project --force
# (re-run overwrites .cursor/mcp.json and SEED.md)
```

From the MCP repo root. Keep this file open in your seeded project as the single reference.
