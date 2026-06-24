#!/usr/bin/env node
import { runCliSetup } from "./setup/wizard-cli.js";
import { runGuiSetup, showSetupMenu } from "./setup/wizard-gui.js";
import { isSetupComplete } from "./setup/state.js";
import { startMcpServer } from "./mcp-server.js";

function printHelp(): void {
  console.log(`
Apple Notes Ideas MCP

Usage:
  apple-notes-ideas-mcp                 Start MCP server (stdio, for Cursor)
  apple-notes-ideas-mcp setup           Interactive terminal setup wizard
  apple-notes-ideas-mcp setup --gui     Native macOS setup dialogs
  apple-notes-ideas-mcp setup --force   Re-run setup
  apple-notes-ideas-mcp app             Launch app menu / setup (macOS)

Setup writes ~/.cursor/mcp.json and creates the "Apple Notes" folder.
`);
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const command = args[0];

  if (!command || command === "serve" || command === "mcp") {
    await startMcpServer();
    return;
  }

  if (command === "help" || command === "--help" || command === "-h") {
    printHelp();
    return;
  }

  if (command === "setup") {
    const force = args.includes("--force");
    const gui = args.includes("--gui");
    const nonInteractive = args.includes("--yes") || args.includes("-y");
    const ideaIdx = args.indexOf("--idea");
    const firstIdea = ideaIdx >= 0 ? args[ideaIdx + 1] : undefined;

    if (gui) {
      process.exit(await runGuiSetup());
    }

    process.exit(await runCliSetup({ force, nonInteractive, firstIdea }));
  }

  if (command === "app") {
    if (isSetupComplete()) {
      process.exit(await showSetupMenu());
    }
    process.exit(await runGuiSetup());
  }

  console.error(`Unknown command: ${command}`);
  printHelp();
  process.exit(1);
}

main().catch((err) => {
  console.error("[apple-notes-ideas-mcp] Fatal:", err);
  process.exit(1);
});
