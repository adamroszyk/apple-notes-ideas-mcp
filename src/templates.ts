import {
  LOOPS_FOLDER,
  NEXT_STEPS_NOTE,
  ROOT_FOLDER,
} from "./constants.js";

export const SERVER_INSTRUCTIONS = `# Apple Notes Ideas MCP

You are connected to the user's Apple Notes via a structured **ideas workspace**.

## Folder structure (mandatory convention)

\`\`\`
${ROOT_FOLDER}/                          ← root (call setup_root_folder first)
├── {Idea Name}/                         ← one subfolder per idea/project
│   ├── ${NEXT_STEPS_NOTE}/              ← subfolder per note (note lives inside)
│   │   └── ${NEXT_STEPS_NOTE}           ← orchestrator plan (Markdown body)
│   ├── {Other Note Title}/              ← each note = its own subfolder
│   │   └── {Other Note Title}
│   └── ${LOOPS_FOLDER}/                 ← loop agent workspace (auto-created)
│       ├── {loop-name}/
│       │   ├── Loop Definition.md
│       │   └── Loop Run YYYY-MM-DD ...
\`\`\`

**Rules:**
- Always use \`setup_root_folder\` before creating ideas if the user is new.
- Create ideas with \`create_idea\`, notes with \`create_note\` (creates subfolder + note).
- Use \`generate_next_steps\` to write/update the orchestrator plan in \`${NEXT_STEPS_NOTE}\`.
- Explain this structure to the user when they first connect.

## Agent roles

### Orchestrator agent
- Reads \`${NEXT_STEPS_NOTE}\` inside each idea folder.
- **Must ask clarifying questions** before treating the plan as final.
- Refines the plan until the path forward is unambiguous.
- Updates \`${NEXT_STEPS_NOTE}\` via \`generate_next_steps\` or \`update_note\` as answers arrive.
- Tracks open questions as unchecked items in the plan.

### Loop designer / runner agent
- Works inside \`${LOOPS_FOLDER}/\` under each idea.
- Creates loops with \`create_loop\` (definition note: cadence, triggers, success criteria).
- **Manual runs:** user or AI calls \`run_loop\`.
- **Automatic runs:** \`schedule_loop\` registers intent; user enables macOS Shortcuts/cron later (documented in README).
- Each run appends a dated \`Loop Run\` note with findings and next actions.

## Recommended first-time flow

1. \`get_workspace_info\` — confirm structure with user
2. \`setup_root_folder\` — create \`${ROOT_FOLDER}\`
3. \`create_idea\` — new project folder
4. \`generate_next_steps\` — draft plan with open questions
5. Ask clarifying questions; update plan
6. \`create_loop\` when ready for iterative exploration
`;

export interface NextStepsParams {
  ideaName: string;
  vision?: string;
  context?: string;
  openQuestions?: string[];
  phases?: string[];
}

export function buildNextStepsMarkdown(params: NextStepsParams): string {
  const {
    ideaName,
    vision = "_Describe the core idea in 2–3 sentences._",
    context = "",
    openQuestions = defaultOpenQuestions(ideaName),
    phases = defaultPhases(),
  } = params;

  const date = new Date().toISOString().slice(0, 10);

  return `# NextSteps — ${ideaName}

> Generated: ${date}  
> Status: **Draft** — orchestrator must ask clarifying questions before execution

## Vision sketch

${vision}

${context ? `## Context\n\n${context}\n` : ""}
## Open questions (resolve before building)

The orchestrator agent **must** discuss these with the user and check them off when answered:

${openQuestions.map((q) => `- [ ] ${q}`).join("\n")}

## Assumed constraints

- _List technical, time, or scope constraints once clarified._
- _Mark assumptions explicitly until validated._

## Phased plan

${phases.map((p) => `- ${p}`).join("\n")}

## Orchestrator handoff

1. Read this note via \`get_note\` (idea: \`${ideaName}\`, note: \`${NEXT_STEPS_NOTE}\`).
2. Ask the user each open question; do not skip clarification.
3. Update this file with \`generate_next_steps\` or \`update_note\` as answers arrive.
4. When all critical questions are resolved, change status to **Ready** and break work into concrete tasks.
5. Create additional notes (\`create_note\`) for research, specs, or task logs as needed.

## Loop agent handoff

1. Ensure \`${LOOPS_FOLDER}/\` exists under this idea (\`create_loop\` creates it).
2. Design loops that validate assumptions, gather feedback, or iterate on the idea.
3. Document each loop in \`Loop Definition.md\` (cadence, trigger: manual | scheduled, exit criteria).
4. Run manually with \`run_loop\` or register automation with \`schedule_loop\`.
5. Append findings to each \`Loop Run\` note; link back to open questions above.

---
_Managed by [apple-notes-ideas-mcp](https://github.com/adam/apple-notes-ideas-mcp)_
`;
}

function defaultOpenQuestions(ideaName: string): string[] {
  return [
    `What problem does "${ideaName}" solve, and for whom?`,
    "What does success look like in 30 days? In 90 days?",
    "What is explicitly out of scope for the first version?",
    "What dependencies, tools, or platforms are required?",
    "What are the biggest unknowns or risks?",
    "Who makes final decisions when trade-offs arise?",
  ];
}

function defaultPhases(): string[] {
  return [
    "**Phase 0 — Clarification:** Resolve all open questions; update this document.",
    "**Phase 1 — Sketch:** Outline architecture, UX, or approach at a high level.",
    "**Phase 2 — Prototype:** Build the smallest testable slice.",
    "**Phase 3 — Iterate:** Run loops (manual or scheduled) and refine.",
    "**Phase 4 — Ship / Park:** Deliver, document, or archive with rationale.",
  ];
}

export function buildLoopDefinitionMarkdown(params: {
  loopName: string;
  ideaName: string;
  purpose: string;
  cadence?: string;
  trigger?: "manual" | "scheduled" | "both";
  steps?: string[];
  successCriteria?: string[];
}): string {
  const {
    loopName,
    ideaName,
    purpose,
    cadence = "Weekly (adjust after first run)",
    trigger = "manual",
    steps = [
      "Review open questions in NextSteps.md",
      "Execute one small experiment or research task",
      "Record findings in a Loop Run note",
      "Update NextSteps.md if assumptions changed",
    ],
    successCriteria = [
      "At least one open question answered or invalidated",
      "Clear next action for orchestrator or user",
    ],
  } = params;

  return `# Loop Definition — ${loopName}

> Idea: **${ideaName}**  
> Trigger: **${trigger}** | Cadence: ${cadence}

## Purpose

${purpose}

## Steps (each run)

${steps.map((s, i) => `${i + 1}. ${s}`).join("\n")}

## Success criteria

${successCriteria.map((s) => `- ${s}`).join("\n")}

## Automation

- **Manual:** call MCP tool \`run_loop\` with \`loop_name\` and optional \`findings\`.
- **Scheduled:** call \`schedule_loop\` to register; pair with macOS Shortcuts or \`launchd\` (see README).

## Run history

_(Loop Run notes are created automatically below this folder.)_
`;
}

export function buildLoopRunMarkdown(params: {
  loopName: string;
  ideaName: string;
  trigger: "manual" | "scheduled";
  findings?: string;
  nextActions?: string[];
}): string {
  const now = new Date().toISOString();
  const {
    loopName,
    ideaName,
    trigger,
    findings = "_No findings recorded yet._",
    nextActions = ["Review findings with user", "Update NextSteps.md if needed"],
  } = params;

  return `# Loop Run — ${loopName}

> Idea: **${ideaName}**  
> Trigger: **${trigger}**  
> Executed: ${now}

## Findings

${findings}

## Next actions

${nextActions.map((a) => `- [ ] ${a}`).join("\n")}

## Orchestrator sync

- [ ] Open questions in NextSteps.md reviewed
- [ ] Plan updated if assumptions changed
`;
}
