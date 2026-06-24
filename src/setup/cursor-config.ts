import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { MCP_SERVER_ID, CURSOR_MCP_GLOBAL } from "./paths.js";

export interface McpServerEntry {
  type?: "stdio";
  command: string;
  args?: string[];
  env?: Record<string, string>;
}

export interface CursorMcpConfig {
  mcpServers?: Record<string, McpServerEntry>;
}

export function readCursorMcpConfig(path: string = CURSOR_MCP_GLOBAL): CursorMcpConfig {
  try {
    const raw = readFileSync(path, "utf8");
    return JSON.parse(raw) as CursorMcpConfig;
  } catch {
    return { mcpServers: {} };
  }
}

export function buildMcpEntry(params: {
  command: string;
  args?: string[];
  env?: Record<string, string>;
}): McpServerEntry {
  return {
    type: "stdio",
    command: params.command,
    ...(params.args?.length ? { args: params.args } : {}),
    ...(params.env && Object.keys(params.env).length ? { env: params.env } : {}),
  };
}

export function mergeAppleNotesMcpConfig(params: {
  command: string;
  args?: string[];
  env?: Record<string, string>;
  configPath?: string;
}): { path: string; entry: McpServerEntry; created: boolean } {
  const configPath = params.configPath ?? CURSOR_MCP_GLOBAL;
  const existing = readCursorMcpConfig(configPath);
  const created = !existing.mcpServers?.[MCP_SERVER_ID];

  const next: CursorMcpConfig = {
    ...existing,
    mcpServers: {
      ...existing.mcpServers,
      [MCP_SERVER_ID]: buildMcpEntry(params),
    },
  };

  mkdirSync(dirname(configPath), { recursive: true });
  writeFileSync(configPath, JSON.stringify(next, null, 2) + "\n", "utf8");

  return {
    path: configPath,
    entry: next.mcpServers![MCP_SERVER_ID]!,
    created,
  };
}

export function getRecommendedMcpEntry(params: {
  useAppLauncher: boolean;
  launcherPath: string;
  serverEntry: string;
  nodePath: string;
}): { command: string; args: string[]; env?: Record<string, string> } {
  if (params.useAppLauncher) {
    return { command: params.launcherPath, args: [] };
  }

  return {
    command: params.nodePath,
    args: [params.serverEntry],
    env: {
      APPLE_NOTES_IDEAS_ROOT: resolve(dirname(params.serverEntry), ".."),
      APPLE_NOTES_MCP_ENTRY: params.serverEntry,
    },
  };
}
