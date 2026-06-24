import { setupRootFolder } from "../notes/client.js";

export interface PermissionCheckResult {
  ok: boolean;
  message: string;
  code?: string;
}

export async function checkNotesAutomationPermission(): Promise<PermissionCheckResult> {
  try {
    const result = await setupRootFolder();
    return {
      ok: true,
      message: result.message,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    const permissionDenied =
      message.includes("PERMISSION_DENIED") ||
      message.includes("Not authorized") ||
      message.includes("Automation permission");

    return {
      ok: false,
      message: permissionDenied
        ? "macOS blocked access to Notes. Grant Automation permission in System Settings → Privacy & Security → Automation."
        : message,
      code: permissionDenied ? "PERMISSION_DENIED" : "NOTES_ERROR",
    };
  }
}
