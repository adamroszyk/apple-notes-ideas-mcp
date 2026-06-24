import TurndownService from "turndown";
import {
  DEFAULT_ACCOUNT,
  LOOP_DEFINITION_NOTE,
  LOOPS_FOLDER,
  NEXT_STEPS_NOTE,
  ROOT_FOLDER,
} from "../constants.js";
import {
  buildLoopDefinitionMarkdown,
  buildLoopRunMarkdown,
  buildNextStepsMarkdown,
  type NextStepsParams,
} from "../templates.js";
import { runJxa } from "./runner.js";

const turndown = new TurndownService({ headingStyle: "atx", bulletListMarker: "-" });

function baseArgs(overrides: Record<string, unknown> = {}) {
  return {
    account: DEFAULT_ACCOUNT,
    rootFolder: ROOT_FOLDER,
    loopsFolder: LOOPS_FOLDER,
    ...overrides,
  };
}

export function htmlToMarkdown(html: string): string {
  if (!html?.trim()) return "";
  try {
    return turndown.turndown(html);
  } catch {
    return html.replace(/<[^>]+>/g, "");
  }
}

export async function setupRootFolder() {
  return runJxa<{ rootFolder: string; created: boolean; message: string; account: string }>(
    "setup-root.js",
    baseArgs(),
  );
}

export async function listIdeas() {
  return runJxa<{
    rootFolder: string;
    ideaCount: number;
    ideas: Array<{ name: string; noteSubfolderCount: number; noteCount: number }>;
  }>("list-ideas.js", baseArgs());
}

export async function getIdeaStructure(ideaName: string) {
  return runJxa<{
    ideaName: string;
    noteSubfolders: Array<{ name: string; notes: Array<{ id: string; title: string }> }>;
    directNotes: Array<{ id: string; title: string }>;
    loopsFolder: string | null;
  }>("get-idea-structure.js", baseArgs({ ideaName }));
}

export async function createIdea(ideaName: string) {
  return runJxa<{ ideaName: string; created: boolean; message: string }>(
    "create-idea.js",
    baseArgs({ ideaName }),
  );
}

export async function createNote(params: {
  ideaName: string;
  noteTitle: string;
  body?: string;
  parentPath?: string;
}) {
  return runJxa<{
    ideaName: string;
    noteTitle: string;
    subfolderCreated: boolean;
    noteCreated: boolean;
    id: string;
    path: string;
    message: string;
  }>("create-note.js", baseArgs(params));
}

export async function getNote(ideaName: string, noteTitle: string, maxChars?: number) {
  const result = await runJxa<{
    id: string;
    title: string;
    bodyHtml: string;
    bodyPlain: string;
    truncated: boolean;
    modified: string;
  }>("get-note.js", baseArgs({ ideaName, noteTitle, maxChars }));

  return {
    ...result,
    bodyMarkdown: htmlToMarkdown(result.bodyHtml) || result.bodyPlain,
  };
}

export async function updateNote(params: {
  ideaName: string;
  noteTitle: string;
  body: string;
  mode?: "replace" | "append";
  newTitle?: string;
}) {
  return runJxa<{ id: string; title: string; message: string }>("update-note.js", baseArgs(params));
}

export async function searchNotes(params: {
  query: string;
  scope?: "all" | "title" | "body";
  limit?: number;
  ideaName?: string;
}) {
  return runJxa<{
    query: string;
    count: number;
    results: Array<{
      id: string;
      title: string;
      ideaName: string;
      subfolder: string;
      preview: string;
    }>;
  }>("search-notes.js", baseArgs(params));
}

export async function listLoops(ideaName: string) {
  return runJxa<{
    ideaName: string;
    loopsFolder: string;
    exists: boolean;
    loopCount: number;
    loops: Array<{ name: string; hasDefinition: boolean; runCount: number }>;
  }>("list-loops.js", baseArgs({ ideaName }));
}

export async function generateNextSteps(params: NextStepsParams & { replace?: boolean }) {
  await createIdea(params.ideaName);
  const markdown = buildNextStepsMarkdown(params);

  const existing = await getNoteSafe(params.ideaName, NEXT_STEPS_NOTE);
  if (existing) {
    return updateNote({
      ideaName: params.ideaName,
      noteTitle: NEXT_STEPS_NOTE,
      body: markdown,
      mode: params.replace === false ? "append" : "replace",
    });
  }

  return createNote({
    ideaName: params.ideaName,
    noteTitle: NEXT_STEPS_NOTE,
    body: markdown,
  });
}

async function getNoteSafe(ideaName: string, noteTitle: string) {
  try {
    return await getNote(ideaName, noteTitle);
  } catch {
    return null;
  }
}

export async function createLoop(params: {
  ideaName: string;
  loopName: string;
  purpose: string;
  cadence?: string;
  trigger?: "manual" | "scheduled" | "both";
  steps?: string[];
  successCriteria?: string[];
}) {
  await createIdea(params.ideaName);

  const definitionMd = buildLoopDefinitionMarkdown({
    loopName: params.loopName,
    ideaName: params.ideaName,
    purpose: params.purpose,
    cadence: params.cadence,
    trigger: params.trigger,
    steps: params.steps,
    successCriteria: params.successCriteria,
  });

  return createNote({
    ideaName: params.ideaName,
    noteTitle: LOOP_DEFINITION_NOTE,
    body: definitionMd,
    parentPath: `${LOOPS_FOLDER}/${params.loopName}`,
  });
}

export async function runLoop(params: {
  ideaName: string;
  loopName: string;
  trigger?: "manual" | "scheduled";
  findings?: string;
  nextActions?: string[];
}) {
  const trigger = params.trigger ?? "manual";
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  const runTitle = `Loop Run ${timestamp}`;

  const runMd = buildLoopRunMarkdown({
    loopName: params.loopName,
    ideaName: params.ideaName,
    trigger,
    findings: params.findings,
    nextActions: params.nextActions,
  });

  return createNote({
    ideaName: params.ideaName,
    noteTitle: runTitle,
    body: runMd,
    parentPath: `${LOOPS_FOLDER}/${params.loopName}`,
  });
}

export interface ScheduledLoopEntry {
  ideaName: string;
  loopName: string;
  cadence: string;
  registeredAt: string;
  instructions: string;
}

const scheduledLoops: ScheduledLoopEntry[] = [];

export function scheduleLoop(params: {
  ideaName: string;
  loopName: string;
  cadence: string;
}): ScheduledLoopEntry {
  const entry: ScheduledLoopEntry = {
    ideaName: params.ideaName,
    loopName: params.loopName,
    cadence: params.cadence,
    registeredAt: new Date().toISOString(),
    instructions:
      "Automatic execution requires a local trigger. Options: (1) macOS Shortcuts running `npx apple-notes-ideas-mcp` with env APPLE_NOTES_AUTO_LOOP, (2) launchd plist calling the same, (3) ask Cursor agent to run `run_loop` on schedule. See README.",
  };
  scheduledLoops.push(entry);
  return entry;
}

export function listScheduledLoops() {
  return [...scheduledLoops];
}

export { NEXT_STEPS_NOTE, LOOPS_FOLDER, ROOT_FOLDER, LOOP_DEFINITION_NOTE };
