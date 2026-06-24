import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { APP_SUPPORT_DIR } from "./paths.js";
import { isSetupComplete, resetSetupState } from "./state.js";
import { runFullSetup, summarizeResults } from "./steps.js";

export async function runCliSetup(options: {
  force?: boolean;
  nonInteractive?: boolean;
  firstIdea?: string;
}): Promise<number> {
  if (isSetupComplete() && !options.force) {
    console.log("Setup already completed.");
    console.log("Run with --force to run again.\n");
    console.log("  apple-notes-ideas-mcp setup --force");
    return 0;
  }

  if (options.force) {
    resetSetupState();
  }

  console.log("\n Apple Notes Ideas — Setup\n");
  console.log("This will configure Cursor MCP and your Notes workspace.\n");

  const result = await runFullSetup({
    interactive: !options.nonInteractive,
    firstIdeaName: options.firstIdea,
  });

  for (const line of summarizeResults(result.results, result.state).split("\n")) {
    console.log(line);
  }

  mkdirSync(APP_SUPPORT_DIR, { recursive: true });
  const promptPath = join(APP_SUPPORT_DIR, "first-session-prompt.txt");
  writeFileSync(promptPath, result.prompt, "utf8");
  console.log(`\nFirst-session prompt saved to:\n  ${promptPath}\n`);
  console.log("--- Copy into Cursor ---\n");
  console.log(result.prompt);
  console.log("\n------------------------\n");

  const failed = result.results.some((r) => !r.ok && !r.skipped && !["cursor"].includes(r.id));
  return failed ? 1 : 0;
}
