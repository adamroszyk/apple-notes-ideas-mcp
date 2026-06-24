import { execSync } from "node:child_process";
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const APP_NAME = "Apple Notes Ideas";
export const MCP_SERVER_ID = "apple-notes-ideas";
export const APP_SUPPORT_DIR = join(
  homedir(),
  "Library",
  "Application Support",
  APP_NAME,
);
export const SETUP_STATE_FILE = join(APP_SUPPORT_DIR, "setup.json");
export const CURSOR_MCP_GLOBAL = join(homedir(), ".cursor", "mcp.json");
export const CURSOR_APP_DIR = join(homedir(), ".cursor");

const moduleDir = dirname(fileURLToPath(import.meta.url));

export function resolvePackageRoot(): string {
  if (process.env.APPLE_NOTES_IDEAS_ROOT) {
    return resolve(process.env.APPLE_NOTES_IDEAS_ROOT);
  }

  const fromModule = resolve(moduleDir, "..", "..");
  if (existsSync(join(fromModule, "dist", "index.js"))) {
    return fromModule;
  }

  const fromBundle = resolve(moduleDir, "..");
  if (existsSync(join(fromBundle, "index.js"))) {
    return fromBundle;
  }

  return fromModule;
}

export function resolveMcpServerEntry(): string {
  if (process.env.APPLE_NOTES_MCP_ENTRY) {
    return resolve(process.env.APPLE_NOTES_MCP_ENTRY);
  }

  const root = resolvePackageRoot();
  const bundled = join(root, "index.js");
  if (existsSync(bundled)) return bundled;

  const distEntry = join(root, "dist", "index.js");
  if (existsSync(distEntry)) return distEntry;

  return distEntry;
}

export function resolveMcpLauncherPath(): string {
  if (process.env.APPLE_NOTES_MCP_LAUNCHER) {
    return resolve(process.env.APPLE_NOTES_MCP_LAUNCHER);
  }

  const appLauncher = process.env.APPLE_NOTES_APP_LAUNCHER;
  if (appLauncher && existsSync(appLauncher)) {
    return appLauncher;
  }

  const bundled = bundledAppLauncher();
  if (bundled) return bundled;

  return resolveMcpServerEntry();
}

export function resolveNodeBinary(): string {
  if (process.env.APPLE_NOTES_NODE) {
    return process.env.APPLE_NOTES_NODE;
  }

  const candidates = [
    "/opt/homebrew/bin/node",
    "/usr/local/bin/node",
    "/usr/bin/node",
  ];

  if (process.execPath.endsWith("node") || process.execPath.includes("node")) {
    candidates.unshift(process.execPath);
  }

  for (const candidate of candidates) {
    if (existsSync(candidate)) {
      return candidate;
    }
  }

  return "node";
}

export function defaultAppInstallPath(): string {
  return "/Applications/Apple Notes Ideas.app";
}

export function bundledAppLauncher(): string | null {
  const appPath = process.env.APPLE_NOTES_APP_PATH ?? defaultAppInstallPath();
  const launcher = join(appPath, "Contents", "MacOS", "mcp-server");
  return existsSync(launcher) ? launcher : null;
}

export function isMacOSAppBundle(): boolean {
  return process.env.APPLE_NOTES_APP_BUNDLE === "1";
}

export function cursorInstalled(): boolean {
  return existsSync(CURSOR_APP_DIR);
}

export function nodeMeetsMinimum(): { ok: boolean; version: string | null; path: string } {
  const nodePath = resolveNodeBinary();
  try {
    const version = execSync(`"${nodePath}" -v`, { encoding: "utf8" }).trim();
    const major = Number.parseInt(version.replace(/^v/, "").split(".")[0] ?? "0", 10);
    return { ok: major >= 18, version, path: nodePath };
  } catch {
    return { ok: false, version: null, path: nodePath };
  }
}
