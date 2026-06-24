import { execFile } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

const JXA_DIR = join(dirname(fileURLToPath(import.meta.url)), "jxa");

export class NotesAutomationError extends Error {
  constructor(
    message: string,
    readonly code?: string,
  ) {
    super(message);
    this.name = "NotesAutomationError";
  }
}

export async function runJxa<T>(
  scriptName: string,
  args: Record<string, unknown> = {},
): Promise<T> {
  const scriptPath = join(JXA_DIR, scriptName);
  const scriptBody = readFileSync(scriptPath, "utf8");
  const fullScript = `var input = ${JSON.stringify(args)};\n${scriptBody}`;

  try {
    const { stdout, stderr } = await execFileAsync(
      "/usr/bin/osascript",
      ["-l", "JavaScript", "-e", fullScript],
      { maxBuffer: 20 * 1024 * 1024 },
    );

    if (stderr?.trim()) {
      console.error(`[jxa:${scriptName}] ${stderr.trim()}`);
    }

    const trimmed = stdout.trim();
    if (!trimmed) {
      throw new NotesAutomationError(`Empty response from ${scriptName}`);
    }

    const parsed = JSON.parse(trimmed) as { ok?: boolean; data?: T; error?: string; code?: string };
    if (parsed.error) {
      throw new NotesAutomationError(parsed.error, parsed.code);
    }
    return parsed.data as T;
  } catch (err) {
    if (err instanceof NotesAutomationError) throw err;
    const message = err instanceof Error ? err.message : String(err);
    if (message.includes("Not authorized")) {
      throw new NotesAutomationError(
        "macOS Automation permission denied. Enable Notes for Cursor in System Settings → Privacy & Security → Automation.",
        "PERMISSION_DENIED",
      );
    }
    throw new NotesAutomationError(`JXA failed (${scriptName}): ${message}`);
  }
}
