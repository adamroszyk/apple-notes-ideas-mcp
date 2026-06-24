import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { APP_SUPPORT_DIR } from "./paths.js";
import {
  runFullSetup,
  openCursorApp,
  openSystemSettingsAutomation,
  openUrl,
} from "./steps.js";

const execFileAsync = promisify(execFile);

type DialogResult = { button: string; cancelled: boolean };

async function showDialog(
  title: string,
  message: string,
  buttons: string[] = ["OK"],
  defaultButton = "OK",
): Promise<DialogResult> {
  const buttonList = buttons.map((b) => `"${b.replace(/"/g, '\\"')}"`).join(", ");
  const script = `display dialog ${JSON.stringify(message)} with title ${JSON.stringify(title)} buttons {${buttonList}} default button ${JSON.stringify(defaultButton)}`;

  try {
    const { stdout } = await execFileAsync("osascript", ["-e", script]);
    const match = stdout.match(/button returned:(.+)$/);
    return { button: match?.[1]?.trim() ?? defaultButton, cancelled: false };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes("User canceled")) {
      return { button: "Cancel", cancelled: true };
    }
    throw err;
  }
}

async function promptText(title: string, message: string, defaultAnswer = ""): Promise<string | null> {
  const script = `display dialog ${JSON.stringify(message)} with title ${JSON.stringify(title)} default answer ${JSON.stringify(defaultAnswer)}`;

  try {
    const { stdout } = await execFileAsync("osascript", ["-e", script]);
    const match = stdout.match(/text returned:(.+), button returned:/);
    return match?.[1]?.trim() ?? null;
  } catch (err) {
    if (String(err).includes("User canceled")) return null;
    throw err;
  }
}

function savePromptFile(prompt: string): string {
  mkdirSync(APP_SUPPORT_DIR, { recursive: true });
  const path = join(APP_SUPPORT_DIR, "first-session-prompt.txt");
  writeFileSync(path, prompt, "utf8");
  return path;
}

export async function runGuiSetup(): Promise<number> {
  const welcome = await showDialog(
    "Welcome to Apple Notes Ideas",
    "This setup guide will:\n\n• Verify Node.js and Cursor\n• Connect to Apple Notes\n• Configure Cursor MCP automatically\n• Create your \"Apple Notes\" workspace\n\nTakes about 2 minutes.",
    ["Continue", "Cancel"],
    "Continue",
  );

  if (welcome.cancelled || welcome.button === "Cancel") return 0;

  await showDialog(
    "Apple Notes permission",
    "macOS will ask to control Notes.\n\nClick OK, then approve the Automation dialog.\n\nIf missed: System Settings → Privacy & Security → Automation → enable Notes for this app.",
    ["OK"],
  );

  let setup = await runFullSetup({ interactive: false });
  let notesStep = setup.results.find((r) => r.id === "notes");

  while (notesStep && !notesStep.ok) {
    const retry = await showDialog(
      "Notes access needed",
      `${notesStep.message}\n\nOpen Automation settings, enable Notes, then Retry.`,
      ["Open Settings", "Retry", "Quit"],
      "Open Settings",
    );

    if (retry.button === "Open Settings") await openSystemSettingsAutomation();
    if (retry.button === "Quit") return 1;
    if (retry.button === "Retry") {
      setup = await runFullSetup({ interactive: false });
      notesStep = setup.results.find((r) => r.id === "notes");
    } else break;
  }

  if (notesStep && !notesStep.ok) return 1;

  const nodeStep = setup.results.find((r) => r.id === "node");
  if (nodeStep && !nodeStep.ok) {
    const fix = await showDialog(
      "Node.js required",
      `${nodeStep.message}`,
      ["Open nodejs.org", "Quit"],
    );
    if (fix.button === "Open nodejs.org") await openUrl("https://nodejs.org");
    return 1;
  }

  const ideaAnswer = await promptText(
    "First idea (optional)",
    "Name your first idea folder in Apple Notes (leave blank to skip):",
  );

  if (ideaAnswer?.trim()) {
    setup = await runFullSetup({ interactive: false, firstIdeaName: ideaAnswer.trim() });
  }

  const promptPath = savePromptFile(setup.prompt);
  const summary = setup.results.map((r) => `${r.ok || r.skipped ? "✓" : "✗"} ${r.title}`).join("\n");

  const done = await showDialog(
    "Setup complete",
    `${summary}\n\nNext:\n1. Restart Cursor\n2. Enable MCP \"apple-notes-ideas\"\n3. Paste prompt from:\n${promptPath}`,
    ["Open Cursor", "Open Prompt", "Done"],
    "Open Cursor",
  );

  if (done.button === "Open Cursor") await openCursorApp();
  if (done.button === "Open Prompt" && existsSync(promptPath)) {
    await execFileAsync("open", ["-a", "TextEdit", promptPath]);
  }

  return 0;
}

export async function showSetupMenu(): Promise<number> {
  const choice = await showDialog(
    "Apple Notes Ideas",
    "Setup is complete. What would you like to do?",
    ["Run Setup Again", "Open Cursor Prompt", "Quit"],
    "Open Cursor Prompt",
  );

  if (choice.button === "Run Setup Again") return runGuiSetup();

  const promptPath = join(APP_SUPPORT_DIR, "first-session-prompt.txt");
  if (choice.button === "Open Cursor Prompt") {
    if (existsSync(promptPath)) {
      await execFileAsync("open", ["-a", "TextEdit", promptPath]);
    } else {
      await showDialog("Not found", "Run setup first to generate the prompt file.", ["Run Setup Again", "OK"]);
      return runGuiSetup();
    }
  }

  return 0;
}
