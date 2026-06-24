# Release plan — GitHub + X

Launch checklist for **Apple Notes Ideas MCP**: open-source on GitHub, docs site live, optional npm + macOS app release, and announcement on X.

Replace `YOUR_USERNAME` / `adam` with your actual GitHub and X handles before publishing.

---

## Phase 0 — Pre-flight (1–2 hours)

### Repo hygiene

- [ ] Pick final repo name: `apple-notes-ideas-mcp` (recommended) or shorter alias
- [ ] Replace placeholders:
  - [ ] `README.md` — `YOUR_USERNAME` → your GitHub handle
  - [ ] `docs/index.html` — all `github.com/adam/...` links
  - [ ] `package.json` — `repository.url`
  - [ ] `seed/SEED.md` — Pages URL if mentioned
- [ ] Add repo description on GitHub: *"MCP server — Apple Notes ideas workspace for Cursor. Local, no API keys."*
- [ ] Add topics: `mcp`, `cursor`, `apple-notes`, `macos`, `model-context-protocol`, `ai-agents`
- [ ] Commit any uncommitted work (seed, SEED.md, etc.)

### Quality gate

- [ ] `npm run build` passes
- [ ] `npm run setup -- --yes` works on your Mac
- [ ] `npm run build:macos-app` produces `build/Apple Notes Ideas.app`
- [ ] Smoke test in a seeded project (`npm run seed -- ~/tmp/test`)
- [ ] Cursor MCP connects and `get_setup_status` succeeds

### Assets ready

- [ ] GitHub repo social preview (see Phase 2)
- [ ] X thread images: hero from `docs/assets/hero.png`, optional 2–3 screenshots/diagrams
- [ ] 15–30 sec screen recording (optional but strong): setup app → Cursor chat calling MCP

---

## Phase 1 — GitHub publish (30 min)

### 1. Create & push repo

```bash
cd "/Users/adam/Desktop/Old/Code projects/Apple Notes MCP"

# Install gh if needed: brew install gh && gh auth login

gh repo create apple-notes-ideas-mcp --public --description "MCP server for Apple Notes + Cursor — ideas, NextSteps plans, agent loops" --source=. --push
```

Or manually:

```bash
git remote add origin https://github.com/YOUR_USERNAME/apple-notes-ideas-mcp.git
git push -u origin main
```

### 2. Enable GitHub Pages

1. **Settings → Pages → Build and deployment → GitHub Actions**
2. Push to `main` triggers `.github/workflows/pages.yml`
3. Confirm live at: **https://YOUR_USERNAME.github.io/apple-notes-ideas-mcp/**

### 3. GitHub Release v1.0.0

Build the macOS app and tag:

```bash
npm run build:macos-app
cd build && zip -r "../Apple-Notes-Ideas-v1.0.0-macos.zip" "Apple Notes Ideas.app" && cd ..
```

Create release:

```bash
gh release create v1.0.0 \
  --title "v1.0.0 — Apple Notes Ideas for Cursor" \
  --notes-file .github/RELEASE_NOTES_v1.0.0.md \
  "Apple-Notes-Ideas-v1.0.0-macos.zip"
```

Release notes should include:

- What it does (one paragraph)
- Requirements (macOS, Node 18+, Cursor, Notes)
- Install: download `.zip` → Applications → run setup app
- Alternative: `npx` / clone + `npm run setup -- --gui`
- Link to docs site
- Known limitations (macOS only, JXA, etc.)

### 4. Repo polish

- [ ] Pin README badge row (optional): `macOS` `MCP` `Cursor` `MIT`
- [ ] Add **About** website URL → GitHub Pages docs
- [ ] Enable **Issues** (and optionally Discussions for support)
- [ ] Add `CONTRIBUTING.md` one-liner or “PRs welcome” in README (already there)

### 5. npm (optional, same week or later)

```bash
npm login
# Ensure "name" in package.json is available: apple-notes-ideas-mcp
npm publish --access public
```

Update README install to:

```json
"command": "npx",
"args": ["-y", "apple-notes-ideas-mcp"]
```

---

## Phase 2 — GitHub discoverability

### Social preview image

Add `docs/assets/og-image.png` (1200×630) or use `hero.png`, then in repo **Settings → General → Social preview** upload it.

Suggested text on image:

> Apple Notes Ideas MCP  
> Connect Apple Notes to Cursor · Local · Open source

### README above-the-fold

First lines should answer: **what**, **who**, **how fast**:

- Connect Apple Notes to Cursor via MCP
- Guided macOS setup app
- Link to docs + Releases download

(Already mostly done — verify after username swap.)

### Optional listings (post-launch week)

- [ ] [cursor.directory](https://cursor.directory) — submit MCP server
- [ ] Awesome MCP lists / Hacker News Show HN (see X timing below)
- [ ] Product Hunt (macOS dev tools) — optional, heavier lift

---

## Phase 3 — X (Twitter) launch

### Positioning (pick one primary angle)

| Angle | Hook |
|-------|------|
| **Builder** | "I open-sourced an MCP server so Cursor can read/write your Apple Notes" |
| **Workflow** | "Turn Apple Notes into an AI idea lab — orchestrator plans + loops in Cursor" |
| **Privacy** | "100% local. No API keys. Your notes never leave your Mac." |

Recommended primary: **Builder + Privacy**. Secondary: workflow/NextSteps.md.

### Thread structure (7–9 posts)

**Post 1 — Hook**

> I built an open-source MCP server that connects Apple Notes to Cursor.
>
> • Structured idea folders in Notes  
> • AI writes NextSteps.md (orchestrator plans)  
> • Agent loops for iteration  
> • Guided macOS setup — no manual JSON  
> • 100% local on your Mac  
>
> GitHub ↓

Attach: `hero.png` or 15s demo GIF/video.

**Post 2 — Problem**

> Apple Notes is where ideas live. Cursor is where you build.  
> But there was no clean bridge — until MCP.  
>
> This gives Cursor 14 tools to list, search, create, and plan inside your Notes workspace.

**Post 3 — How it works**

> Folder structure in Notes:
>
> Apple Notes/  
> └── Your Idea/  
>     ├── NextSteps.md/  ← AI plan + clarifying questions  
>     └── Loops/         ← iteration cycles  
>
> Each note = its own subfolder. The AI knows the convention.

Attach: `folder-structure.png`

**Post 4 — Setup**

> Install in ~2 minutes:
>
> 1. Download Apple Notes Ideas.app (GitHub Releases)  
> 2. Run the setup wizard  
> 3. Restart Cursor → enable MCP  
> 4. Paste one prompt — done  
>
> Docs: [your-pages-url]

Attach: `setup-wizard.png` or short screen recording

**Post 5 — Cursor**

> In Cursor chat you can say:
>
> "Call get_workspace_info and create an idea for my new project"
>
> The orchestrator agent reads NextSteps.md, asks clarifying questions, and refines the plan with you.

Attach: `cursor-chat-usage.png`

**Post 6 — Who it's for**

> Built for:
> • macOS devs using Cursor  
> • People who capture ideas in Apple Notes  
> • Anyone who wants local MCP — no cloud, no keys  
>
> Not for: Windows/Linux (Notes is Mac-only)

**Post 7 — CTA**

> ⭐ Star on GitHub if useful  
> 🔗 [repo link]  
> 📖 [docs link]  
>  
> MIT license. Issues welcome.  
>  
> What would you sync from Notes into Cursor first?

### X logistics

| Item | Recommendation |
|------|----------------|
| **When** | Tue–Thu, 9–11am or 1–3pm your audience timezone |
| **Hashtags** | 2–4 max: `#Cursor` `#MCP` `#AppleNotes` `#buildinpublic` |
| **Link** | Docs site in thread (better preview than raw GitHub); pin repo link in bio |
| **Pin** | Pin Post 1 after 24h if engagement is good |
| **Replies** | Pre-write FAQ: "Windows?" / "Notion?" / "How vs Claude Desktop?" |

### Single-post alternative (if no thread)

> Open-sourced: Apple Notes ↔ Cursor via MCP  
>
> Guided macOS app, NextSteps orchestrator plans, agent loops. Local only.  
>
> [docs link] · [github link]  
>
> #Cursor #MCP #AppleNotes

---

## Phase 4 — Launch day timeline

| Time | Action |
|------|--------|
| T-1 day | Final smoke test; upload Release `.zip`; Pages live |
| T-0 morning | Push repo public; verify Release + Pages |
| T-0 +30m | Post X thread (posts 1–3) |
| T-0 +2h | Posts 4–7; reply to early comments |
| T-0 +1 day | npm publish (optional); Show HN if you want dev traffic |
| T+3 days | Short follow-up post: "X people starred / one thing I learned" |

---

## Phase 5 — Post-launch (ongoing)

- [ ] Respond to GitHub Issues within 48h
- [ ] Track: stars, Release downloads, Pages visits (GitHub Insights)
- [ ] v1.1 backlog: `list_recent_notes` (last 7 days) — you already teased this
- [ ] Quote-tweet users who try it (with permission)
- [ ] Update docs when npm goes live

---

## Copy-paste blocks

### GitHub repo About

**Description:** MCP server connecting Apple Notes to Cursor — ideas workspace, NextSteps plans, agent loops. macOS, local, MIT.

**Website:** https://YOUR_USERNAME.github.io/apple-notes-ideas-mcp/

### X bio line (temporary)

Building Apple Notes Ideas MCP — Notes inside Cursor · open source

### Release one-liner

Connect Apple Notes to Cursor with a guided macOS setup app, structured idea folders, and orchestrator/loop agents. 100% local.

---

## Open decisions (fill in before launch)

| Decision | Your choice |
|----------|-------------|
| GitHub username/org | _______________ |
| X handle | _______________ |
| npm publish now or later? | _______________ |
| Thread vs single post | _______________ |
| Demo video yes/no | _______________ |
| Show HN same day? | _______________ |

---

## Quick command recap

```bash
# Pre-flight
npm run build && npm run build:macos-app

# GitHub
gh repo create apple-notes-ideas-mcp --public --source=. --push
gh release create v1.0.0 --title "v1.0.0" --notes "See RELEASE_NOTES" *.zip

# Seed test project for demo
npm run seed -- ~/Projects/apple-notes-demo
```

Good luck — ship it. 🚀
