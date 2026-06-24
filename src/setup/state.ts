import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { SETUP_STATE_FILE, APP_SUPPORT_DIR } from "./paths.js";

export interface SetupState {
  version: number;
  completedAt?: string;
  steps: {
    welcome?: boolean;
    nodeChecked?: boolean;
    cursorChecked?: boolean;
    notesPermission?: boolean;
    cursorMcpConfigured?: boolean;
    rootFolderCreated?: boolean;
    firstIdeaCreated?: boolean;
  };
  config: {
    mcpServerPath?: string;
    mcpLauncherPath?: string;
    nodePath?: string;
    cursorMcpPath?: string;
    firstIdeaName?: string;
  };
}

const CURRENT_VERSION = 1;

export function loadSetupState(): SetupState {
  try {
    const raw = readFileSync(SETUP_STATE_FILE, "utf8");
    return JSON.parse(raw) as SetupState;
  } catch {
    return { version: CURRENT_VERSION, steps: {}, config: {} };
  }
}

export function saveSetupState(state: SetupState): void {
  mkdirSync(APP_SUPPORT_DIR, { recursive: true });
  writeFileSync(SETUP_STATE_FILE, JSON.stringify(state, null, 2), "utf8");
}

export function isSetupComplete(state: SetupState = loadSetupState()): boolean {
  return Boolean(state.completedAt && state.steps.cursorMcpConfigured && state.steps.notesPermission);
}

export function markStep(
  step: keyof SetupState["steps"],
  patch: Partial<SetupState["config"]> = {},
): SetupState {
  const state = loadSetupState();
  state.steps[step] = true;
  state.config = { ...state.config, ...patch };
  saveSetupState(state);
  return state;
}

export function markSetupComplete(state: SetupState): SetupState {
  state.completedAt = new Date().toISOString();
  saveSetupState(state);
  return state;
}

export function resetSetupState(): void {
  saveSetupState({ version: CURRENT_VERSION, steps: {}, config: {} });
}
