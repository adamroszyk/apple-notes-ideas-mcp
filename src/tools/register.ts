import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import {
  createIdea,
  createLoop,
  createNote,
  generateNextSteps,
  getIdeaStructure,
  getNote,
  htmlToMarkdown,
  listIdeas,
  listLoops,
  listScheduledLoops,
  LOOPS_FOLDER,
  NEXT_STEPS_NOTE,
  ROOT_FOLDER,
  runLoop,
  scheduleLoop,
  searchNotes,
  setupRootFolder,
  updateNote,
} from "../notes/client.js";
import { SERVER_INSTRUCTIONS } from "../templates.js";
import { isSetupComplete, loadSetupState, getFirstSessionPrompt } from "../setup/index.js";
import { CURSOR_MCP_GLOBAL, APP_SUPPORT_DIR } from "../setup/paths.js";

function textResult(data: unknown) {
  return {
    content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }],
  };
}

function errorResult(message: string) {
  return {
    content: [{ type: "text" as const, text: JSON.stringify({ error: message }, null, 2) }],
    isError: true as const,
  };
}

async function handle<T>(fn: () => Promise<T>) {
  try {
    return textResult(await fn());
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return errorResult(message);
  }
}

export function registerTools(server: McpServer): void {
  server.tool(
    "get_setup_status",
    "Check whether local setup is complete (Cursor MCP config, Notes permissions, root folder). Use when user seems new or tools fail.",
    {},
    async () =>
      handle(async () => {
        const state = loadSetupState();
        const complete = isSetupComplete(state);
        return {
          setupComplete: complete,
          steps: state.steps,
          config: state.config,
          cursorMcpPath: state.config.cursorMcpPath ?? CURSOR_MCP_GLOBAL,
          appSupportDir: APP_SUPPORT_DIR,
          setupCommands: {
            terminal: "apple-notes-ideas-mcp setup",
            gui: "apple-notes-ideas-mcp setup --gui",
            macApp: "Open Apple Notes Ideas.app from /Applications",
          },
          ifIncomplete:
            "Ask the user to run the setup wizard (macOS app or `apple-notes-ideas-mcp setup --gui`), restart Cursor, then enable MCP server apple-notes-ideas.",
          firstSessionPrompt: complete
            ? getFirstSessionPrompt(state.config.firstIdeaName)
            : undefined,
        };
      }),
  );

  server.tool(
    "get_workspace_info",
    "Explain the Apple Notes ideas workspace structure, agent roles (orchestrator + loop designer), and recommended workflow. Call this first for new users.",
    {},
    async () =>
      textResult({
        rootFolder: ROOT_FOLDER,
        structure: {
          root: ROOT_FOLDER,
          ideas: "One subfolder per idea/project under root",
          notes: "Each note lives in its own subfolder (subfolder name = note title)",
          nextSteps: `${NEXT_STEPS_NOTE} — orchestrator plan with clarifying questions`,
          loops: `${LOOPS_FOLDER}/ — loop definitions and run logs per idea`,
        },
        agents: {
          orchestrator:
            "Reads NextSteps.md, asks clarifying questions, refines plan until path is clear, updates notes as user answers.",
          loopDesigner:
            "Creates loops under Loops/, runs manually via run_loop or registers schedule_loop for automatic runs.",
        },
        recommendedFlow: [
          "setup_root_folder",
          "create_idea",
          "generate_next_steps",
          "Ask user clarifying questions; update plan",
          "create_loop when ready to iterate",
        ],
        instructions: SERVER_INSTRUCTIONS,
      }),
  );

  server.tool(
    "setup_root_folder",
    `Create the "${ROOT_FOLDER}" root folder in Apple Notes if it does not exist. Required before creating ideas.`,
    {
      account: z.string().optional().describe('Notes account (default: "iCloud")'),
    },
    async ({ account }) => handle(() => setupRootFolder()),
  );

  server.tool(
    "list_ideas",
    `List all idea subfolders under "${ROOT_FOLDER}".`,
    {},
    async () => handle(() => listIdeas()),
  );

  server.tool(
    "get_idea_structure",
    "Get the folder/note tree for one idea, including note subfolders and Loops folder.",
    {
      idea_name: z.string().describe("Name of the idea folder"),
    },
    async ({ idea_name }) => handle(() => getIdeaStructure(idea_name)),
  );

  server.tool(
    "create_idea",
    `Create a new idea subfolder under "${ROOT_FOLDER}".`,
    {
      idea_name: z.string().describe("Name for the new idea/project folder"),
    },
    async ({ idea_name }) => handle(() => createIdea(idea_name)),
  );

  server.tool(
    "create_note",
    "Create a note inside an idea. Creates a subfolder named after the note, then the note inside it (one subfolder per note).",
    {
      idea_name: z.string(),
      note_title: z.string(),
      body: z.string().optional().describe("Markdown or plain text body"),
      parent_path: z
        .string()
        .optional()
        .describe('Nested path under idea, e.g. "Loops/weekly-research"'),
    },
    async ({ idea_name, note_title, body, parent_path }) =>
      handle(() =>
        createNote({
          ideaName: idea_name,
          noteTitle: note_title,
          body,
          parentPath: parent_path,
        }),
      ),
  );

  server.tool(
    "get_note",
    "Read a note by idea name and note title (subfolder name). Returns Markdown body.",
    {
      idea_name: z.string(),
      note_title: z.string(),
      max_chars: z.number().min(100).max(50000).optional(),
    },
    async ({ idea_name, note_title, max_chars }) =>
      handle(async () => {
        const note = await getNote(idea_name, note_title, max_chars);
        return {
          ...note,
          body: note.bodyMarkdown,
          bodyHtml: undefined,
          bodyPlain: undefined,
        };
      }),
  );

  server.tool(
    "update_note",
    "Update an existing note body (replace or append). Optionally rename the note.",
    {
      idea_name: z.string(),
      note_title: z.string(),
      body: z.string(),
      mode: z.enum(["replace", "append"]).optional().default("replace"),
      new_title: z.string().optional(),
    },
    async ({ idea_name, note_title, body, mode, new_title }) =>
      handle(() =>
        updateNote({
          ideaName: idea_name,
          noteTitle: note_title,
          body,
          mode,
          newTitle: new_title,
        }),
      ),
  );

  server.tool(
    "search_notes",
    `Search notes under "${ROOT_FOLDER}" by keyword.`,
    {
      query: z.string(),
      scope: z.enum(["all", "title", "body"]).optional().default("all"),
      limit: z.number().min(1).max(100).optional().default(20),
      idea_name: z.string().optional().describe("Limit search to one idea folder"),
    },
    async ({ query, scope, limit, idea_name }) =>
      handle(() =>
        searchNotes({
          query,
          scope,
          limit,
          ideaName: idea_name,
        }),
      ),
  );

  server.tool(
    "generate_next_steps",
    `Create or update ${NEXT_STEPS_NOTE} for an idea. Generates an orchestrator plan with open clarifying questions, phased plan, and loop agent handoff.`,
    {
      idea_name: z.string(),
      vision: z.string().optional().describe("2-3 sentence vision sketch"),
      context: z.string().optional(),
      open_questions: z.array(z.string()).optional(),
      phases: z.array(z.string()).optional(),
      replace: z.boolean().optional().default(true).describe("Replace existing NextSteps.md content"),
    },
    async ({ idea_name, vision, context, open_questions, phases, replace }) =>
      handle(() =>
        generateNextSteps({
          ideaName: idea_name,
          vision,
          context,
          openQuestions: open_questions,
          phases,
          replace,
        }),
      ),
  );

  server.tool(
    "list_loops",
    `List loops registered under an idea's "${LOOPS_FOLDER}" folder.`,
    {
      idea_name: z.string(),
    },
    async ({ idea_name }) => handle(() => listLoops(idea_name)),
  );

  server.tool(
    "create_loop",
    "Create a loop definition under Loops/{loop_name}/. Used by the loop designer agent.",
    {
      idea_name: z.string(),
      loop_name: z.string(),
      purpose: z.string(),
      cadence: z.string().optional(),
      trigger: z.enum(["manual", "scheduled", "both"]).optional().default("manual"),
      steps: z.array(z.string()).optional(),
      success_criteria: z.array(z.string()).optional(),
    },
    async ({ idea_name, loop_name, purpose, cadence, trigger, steps, success_criteria }) =>
      handle(() =>
        createLoop({
          ideaName: idea_name,
          loopName: loop_name,
          purpose,
          cadence,
          trigger,
          steps,
          successCriteria: success_criteria,
        }),
      ),
  );

  server.tool(
    "run_loop",
    "Manually execute a loop: creates a dated Loop Run note with findings and next actions.",
    {
      idea_name: z.string(),
      loop_name: z.string(),
      findings: z.string().optional(),
      next_actions: z.array(z.string()).optional(),
    },
    async ({ idea_name, loop_name, findings, next_actions }) =>
      handle(() =>
        runLoop({
          ideaName: idea_name,
          loopName: loop_name,
          trigger: "manual",
          findings,
          nextActions: next_actions,
        }),
      ),
  );

  server.tool(
    "schedule_loop",
    "Register a loop for automatic execution. Returns setup instructions (Shortcuts/launchd). In-session registry; pair with external scheduler for true automation.",
    {
      idea_name: z.string(),
      loop_name: z.string(),
      cadence: z.string().describe('e.g. "daily at 9am", "weekly on Monday", "every 6 hours"'),
    },
    async ({ idea_name, loop_name, cadence }) =>
      handle(async () => {
        await createLoop({
          ideaName: idea_name,
          loopName: loop_name,
          purpose: "Scheduled loop — see Loop Definition.md",
          trigger: "scheduled",
          cadence,
        });
        const entry = scheduleLoop({ ideaName: idea_name, loopName: loop_name, cadence });
        return {
          ...entry,
          allScheduled: listScheduledLoops(),
          autoRunHint:
            "Set APPLE_NOTES_AUTO_LOOP='idea|loop' when invoking the server, or use Cursor agent to call run_loop on cadence.",
        };
      }),
  );

  server.tool(
    "list_scheduled_loops",
    "List loops registered for automatic execution in this server session.",
    {},
    async () => handle(async () => ({ scheduled: listScheduledLoops() })),
  );
}

export { htmlToMarkdown };
