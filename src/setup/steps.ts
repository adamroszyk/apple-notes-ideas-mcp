import { createInterface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { createIdea, setupRootFolder } from "../notes/client.js";
import { ROOT_FOLDER } from "../constants.js";
import { mergeAppleNotesMcpConfig, getRecommendedMcpEntry } from "./cursor-config.js";
import { checkNotesAutomationPermission } from "./permissions.js";
import {
  bundledAppLauncher,
  cursorInstalled,
  isMacOSAppBundle,
  nodeMeetsMinimum,
  resolveMcpLauncherPath,
  resolveMcpServerEntry,
  resolveNodeBinary,
  CURSOR_MCP_GLOBAL,
} from "./paths.js";
import { markSetupComplete, markStep, loadSetupState, type SetupState } from "./state.js";

const execFileAsync = promisify(execFile);

export interface SetupStepResult {
  id: string;
  ok: boolean;
  title: string;
  message: string;
  skipped?: boolean;
}

export interface SetupContext {
  useAppLauncher: boolean;
  launcherPath: string;
  serverEntry: string;
  nodePath: string;
  firstIdeaName?: string;
}

export function buildSetupContext(): SetupContext {
  const launcherPath = resolveMcpLauncherPath();
  const serverEntry = resolveMcpServerEntry();
  const nodePath = resolveNodeBinary();
  const useAppLauncher = isMacOSAppBundle() || Boolean(bundledAppLauncher());

  return {
    useAppLauncher,
    launcherPath: bundledAppLauncher() ?? launcherPath,
    serverEntry,
    nodePath,
  };
}

export async function stepCheckNode(): Promise<SetupStepResult> {
  const node = nodeMeetsMinimum();
  if (node.ok) {
    markStep("nodeChecked", { nodePath: node.path });
    return {
      id: "node",
      ok: true,
      title: "Node.js",
      message: `Found ${node.version} at ${node.path}`,
    };
  }

  return {
    id: "node",
    ok: false,
    title: "Node.js",
    message:
      "Node.js 18+ is required. Install from https://nodejs.org or run: brew install node",
  };
}

export async function stepCheckCursor(): Promise<SetupStepResult> {
  if (cursorInstalled()) {
    markStep("cursorChecked");
    return {
      id: "cursor",
      ok: true,
      title: "Cursor",
      message: `Cursor config directory found at ~/.cursor`,
    };
  }

  return {
    id: "cursor",
    ok: false,
    title: "Cursor",
    message:
      "Cursor is not installed yet. Install from https://cursor.com — you can finish MCP setup after installing.",
  };
}

export async function stepNotesPermission(): Promise<SetupStepResult> {
  const result = await checkNotesAutomationPermission();
  if (result.ok) {
    markStep("notesPermission");
    return {
      id: "notes",
      ok: true,
      title: "Apple Notes access",
      message: result.message,
    };
  }

  return {
    id: "notes",
    ok: false,
    title: "Apple Notes access",
    message: result.message,
  };
}

export async function stepConfigureCursorMcp(ctx: SetupContext): Promise<SetupStepResult> {
  const entry = getRecommendedMcpEntry({
    useAppLauncher: ctx.useAppLauncher,
    launcherPath: ctx.launcherPath,
    serverEntry: ctx.serverEntry,
    nodePath: ctx.nodePath,
  });

  const merged = mergeAppleNotesMcpConfig(entry);
  markStep("cursorMcpConfigured", {
    mcpServerPath: ctx.serverEntry,
    mcpLauncherPath: ctx.launcherPath,
    nodePath: ctx.nodePath,
    cursorMcpPath: merged.path,
  });

  return {
    id: "mcp",
    ok: true,
    title: "Cursor MCP config",
    message: merged.created
      ? `Added "${merged.path}" entry for apple-notes-ideas`
      : `Updated existing entry in ${merged.path}`,
  };
}

export async function stepCreateRootFolder(): Promise<SetupStepResult> {
  try {
    const result = await setupRootFolder();
    markStep("rootFolderCreated");
    return {
      id: "root",
      ok: true,
      title: "Notes workspace",
      message: result.message,
    };
  } catch (err) {
    return {
      id: "root",
      ok: false,
      title: "Notes workspace",
      message: err instanceof Error ? err.message : String(err),
    };
  }
}

export async function stepCreateFirstIdea(ideaName?: string): Promise<SetupStepResult> {
  if (!ideaName?.trim()) {
    return {
      id: "idea",
      ok: true,
      title: "First idea",
      message: "Skipped — you can create an idea later in Cursor.",
      skipped: true,
    };
  }

  try {
    await createIdea(ideaName.trim());
    markStep("firstIdeaCreated", { firstIdeaName: ideaName.trim() });
    return {
      id: "idea",
      ok: true,
      title: "First idea",
      message: `Created idea folder "${ideaName.trim()}" under ${ROOT_FOLDER}`,
    };
  } catch (err) {
    return {
      id: "idea",
      ok: false,
      title: "First idea",
      message: err instanceof Error ? err.message : String(err),
    };
  }
}

export function getFirstSessionPrompt(ideaName?: string): string {
  const ideaLine = ideaName
    ? `3. create_idea is already done for "${ideaName}" — call generate_next_steps next.`
    : `3. Ask me for an idea name, then create_idea and generate_next_steps.`;

  return `You have the Apple Notes Ideas MCP connected.

1. Call get_workspace_info and explain the folder structure.
2. Confirm setup_root_folder (root "${ROOT_FOLDER}" should exist).
${ideaLine}
4. Read NextSteps.md and ask each clarifying question one at a time.
5. When I say "create a loop", use create_loop and explain manual vs scheduled runs.`;
}

export async function openSystemSettingsAutomation(): Promise<void> {
  try {
    await execFileAsync("open", [
      "x-apple.systempreferences:com.apple.preference.security?Privacy_Automation",
    ]);
  } catch {
    await execFileAsync("open", ["-b", "com.apple.systempreferences"]);
  }
}

export async function openCursorApp(): Promise<void> {
  try {
    await execFileAsync("open", ["-a", "Cursor"]);
  } catch {
    // Cursor not installed — ignore
  }
}

export async function openUrl(url: string): Promise<void> {
  await execFileAsync("open", [url]);
}

export async function promptFirstIdeaName(interactive: boolean): Promise<string | undefined> {
  if (!interactive) return undefined;

  const rl = createInterface({ input, output });
  try {
    const answer = await rl.question(
      "Optional — name your first idea (Enter to skip): ",
    );
    return answer.trim() || undefined;
  } finally {
    rl.close();
  }
}

export function summarizeResults(results: SetupStepResult[], state: SetupState): string {
  const lines = results.map((r) => {
    const icon = r.skipped ? "○" : r.ok ? "✓" : "✗";
    return `${icon} ${r.title}: ${r.message}`;
  });

  lines.push("");
  lines.push("Next steps:");
  lines.push(`1. Restart Cursor (Settings → MCP → enable apple-notes-ideas)`);
  lines.push(`2. MCP config: ${state.config.cursorMcpPath ?? CURSOR_MCP_GLOBAL}`);
  lines.push("3. Paste the first-session prompt from PROMPTS.md into a new chat");
  return lines.join("\n");
}

export async function runFullSetup(options: {
  interactive?: boolean;
  firstIdeaName?: string;
  skipIdeaPrompt?: boolean;
}): Promise<{ results: SetupStepResult[]; state: SetupState; prompt: string }> {
  markStep("welcome");
  const ctx = buildSetupContext();
  const results: SetupStepResult[] = [];

  const nodeResult = await stepCheckNode();
  results.push(nodeResult);
  if (!nodeResult.ok && !ctx.useAppLauncher) {
    return finalize(results, options.firstIdeaName);
  }

  results.push(await stepCheckCursor());

  const notesResult = await stepNotesPermission();
  results.push(notesResult);
  if (!notesResult.ok) {
    return finalize(results, options.firstIdeaName);
  }

  results.push(await stepConfigureCursorMcp(ctx));
  results.push(await stepCreateRootFolder());

  let ideaName = options.firstIdeaName;
  if (!ideaName && options.interactive && !options.skipIdeaPrompt) {
    ideaName = await promptFirstIdeaName(true);
  }
  results.push(await stepCreateFirstIdea(ideaName));

  return finalize(results, ideaName);
}

/** @deprecated Use runFullSetup */
export async function runSetupSteps(options: {
  interactive?: boolean;
  firstIdeaName?: string;
}): Promise<{ results: SetupStepResult[]; state: SetupState; prompt: string }> {
  return runFullSetup(options);
}

function finalize(
  results: SetupStepResult[],
  ideaName?: string,
): { results: SetupStepResult[]; state: SetupState; prompt: string } {
  const critical = results.filter((r) => !["idea", "cursor"].includes(r.id));
  const allCriticalOk = critical.every((r) => r.ok || r.skipped);

  let state = loadSetupState();
  if (allCriticalOk) {
    state = markSetupComplete(state);
  }

  return {
    results,
    state,
    prompt: getFirstSessionPrompt(ideaName ?? state.config.firstIdeaName),
  };
}
