import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { registerTools } from "./tools/register.js";
import { SERVER_INSTRUCTIONS } from "./templates.js";

export async function startMcpServer(): Promise<void> {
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

  if (process.env.APPLE_NOTES_AUTO_LOOP_ONLY === "1") {
    const spec = process.env.APPLE_NOTES_AUTO_LOOP;
    if (spec) {
      const [ideaName, loopName] = spec.split("|").map((s) => s.trim());
      if (ideaName && loopName) {
        const { runLoop } = await import("./notes/client.js");
        await runLoop({
          ideaName,
          loopName,
          trigger: "scheduled",
          findings: "Automatic loop run triggered via APPLE_NOTES_AUTO_LOOP.",
        });
      }
    }
    return;
  }

  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("[apple-notes-ideas-mcp] Server running on stdio");
}
