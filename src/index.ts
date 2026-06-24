#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { registerTools } from "./tools/register.js";
import { SERVER_INSTRUCTIONS } from "./templates.js";

const server = new McpServer(
  {
    name: "apple-notes-ideas-mcp",
    version: "1.0.0",
  },
  {
    instructions: SERVER_INSTRUCTIONS,
  },
);

registerTools(server);

async function maybeAutoRunLoop(): Promise<void> {
  const spec = process.env.APPLE_NOTES_AUTO_LOOP;
  if (!spec) return;

  const [ideaName, loopName] = spec.split("|").map((s) => s.trim());
  if (!ideaName || !loopName) {
    console.error("[apple-notes-ideas-mcp] APPLE_NOTES_AUTO_LOOP must be 'idea|loop'");
    return;
  }

  const { runLoop } = await import("./notes/client.js");
  try {
    const result = await runLoop({
      ideaName,
      loopName,
      trigger: "scheduled",
      findings: "Automatic loop run triggered via APPLE_NOTES_AUTO_LOOP.",
    });
    console.error(`[apple-notes-ideas-mcp] Auto loop completed: ${JSON.stringify(result)}`);
  } catch (err) {
    console.error(`[apple-notes-ideas-mcp] Auto loop failed: ${err}`);
  }
}

async function main(): Promise<void> {
  if (process.env.APPLE_NOTES_AUTO_LOOP_ONLY === "1") {
    await maybeAutoRunLoop();
    return;
  }

  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("[apple-notes-ideas-mcp] Server running on stdio");
}

main().catch((err) => {
  console.error("[apple-notes-ideas-mcp] Fatal:", err);
  process.exit(1);
});
